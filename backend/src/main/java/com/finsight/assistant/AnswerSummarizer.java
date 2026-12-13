package com.finsight.assistant;

import org.springframework.stereotype.Component;

@Component
public class AnswerSummarizer {

    public String summarize(QueryResult result) {
        if (result.rows().isEmpty()) {
            return "No matching records were found.";
        }
        if (result.rows().size() == 1 && result.rows().getFirst().size() == 1) {
            Object value = result.rows().getFirst().getFirst();
            return "The result is " + (value == null ? "empty" : value) + ".";
        }
        return "Found " + result.rows().size() + " matching result"
                + (result.rows().size() == 1 ? "." : "s.");
    }

    public String visualization(QueryResult result) {
        if (result.columns().size() == 2 && result.rows().size() > 1 && result.rows().size() <= 20
                && result.rows().stream().allMatch(row -> row.size() == 2 && isNumeric(row.get(1)))) {
            return "chart";
        }
        return "table";
    }

    private boolean isNumeric(Object value) {
        return value instanceof Number;
    }
}
