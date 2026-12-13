package com.finsight.assistant;

import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class AssistantService {

    private final LlmClient llmClient;
    private final SqlPromptBuilder promptBuilder;
    private final SqlGenerationParser generationParser;
    private final SqlValidator sqlValidator;
    private final ReadOnlyQueryExecutor queryExecutor;
    private final AnswerSummarizer answerSummarizer;
    private final QueryAuditService queryAuditService;

    public AssistantService(
            LlmClient llmClient,
            SqlPromptBuilder promptBuilder,
            SqlGenerationParser generationParser,
            SqlValidator sqlValidator,
            ReadOnlyQueryExecutor queryExecutor,
            AnswerSummarizer answerSummarizer,
            QueryAuditService queryAuditService
    ) {
        this.llmClient = llmClient;
        this.promptBuilder = promptBuilder;
        this.generationParser = generationParser;
        this.sqlValidator = sqlValidator;
        this.queryExecutor = queryExecutor;
        this.answerSummarizer = answerSummarizer;
        this.queryAuditService = queryAuditService;
    }

    public AssistantQueryResponse query(UUID userId, String question) {
        long startedAt = System.nanoTime();
        String generatedSql = null;
        String validationResult = "LLM_ERROR";
        try {
            SqlGenerationParser.SqlGeneration generation =
                    generationParser.parse(llmClient.generate(promptBuilder.build(question)));
            generatedSql = generation.sql();

            ValidatedSql validatedSql = sqlValidator.validate(generatedSql);
            validationResult = "VALID";

            QueryResult result = queryExecutor.execute(userId, validatedSql.executableSql());
            return new AssistantQueryResponse(
                    answerSummarizer.summarize(result),
                    validatedSql.executableSql(),
                    generation.explanation(),
                    result.columns(),
                    result.rows(),
                    answerSummarizer.visualization(result)
            );
        } catch (SqlValidationException exception) {
            validationResult = "REJECTED";
            throw exception;
        } catch (QueryExecutionException exception) {
            validationResult = "EXECUTION_ERROR";
            throw exception;
        } finally {
            long latencyMs = (System.nanoTime() - startedAt) / 1_000_000;
            queryAuditService.record(userId, question, generatedSql, validationResult, latencyMs);
        }
    }
}
