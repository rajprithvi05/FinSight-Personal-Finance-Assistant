package com.finsight.assistant;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

@Component
public class SqlGenerationParser {

    private final ObjectMapper objectMapper;

    public SqlGenerationParser(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public SqlGeneration parse(String response) {
        String json = response.strip();
        if (json.startsWith("```")) {
            json = json.replaceFirst("^```(?:json)?\\s*", "").replaceFirst("\\s*```$", "");
        }

        try {
            SqlGeneration generation = objectMapper.readValue(json, SqlGeneration.class);
            if (generation.sql() == null || generation.sql().isBlank()
                    || generation.explanation() == null || generation.explanation().isBlank()) {
                throw new LlmException("AI response must include SQL and an explanation");
            }
            return generation;
        } catch (JsonProcessingException exception) {
            throw new LlmException("AI response was not valid JSON", exception);
        }
    }

    public record SqlGeneration(String sql, String explanation) {
    }
}
