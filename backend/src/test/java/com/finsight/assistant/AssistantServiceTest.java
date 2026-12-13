package com.finsight.assistant;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AssistantServiceTest {

    @Mock
    private LlmClient llmClient;

    @Mock
    private SqlPromptBuilder promptBuilder;

    @Mock
    private SqlGenerationParser generationParser;

    @Mock
    private SqlValidator sqlValidator;

    @Mock
    private ReadOnlyQueryExecutor queryExecutor;

    @Mock
    private AnswerSummarizer answerSummarizer;

    @Mock
    private QueryAuditService queryAuditService;

    @InjectMocks
    private AssistantService assistantService;

    @Test
    void rejectedSqlIsNotExecutedAndIsAudited() {
        UUID userId = UUID.randomUUID();
        String question = "Show my email";
        String sql = "SELECT email FROM users";
        when(promptBuilder.build(question)).thenReturn("prompt");
        when(llmClient.generate("prompt")).thenReturn("generation");
        when(generationParser.parse("generation"))
                .thenReturn(new SqlGenerationParser.SqlGeneration(sql, "explanation"));
        when(sqlValidator.validate(sql)).thenThrow(new SqlValidationException("not allow-listed"));

        assertThatThrownBy(() -> assistantService.query(userId, question))
                .isInstanceOf(SqlValidationException.class);

        verifyNoInteractions(queryExecutor, answerSummarizer);
        verify(queryAuditService).record(
                eq(userId),
                eq(question),
                eq(sql),
                eq("REJECTED"),
                anyLong()
        );
    }
}
