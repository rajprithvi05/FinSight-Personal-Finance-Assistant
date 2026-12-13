package com.finsight.assistant;

import java.util.List;

public record AssistantQueryResponse(
        String answer,
        String sql,
        String explanation,
        List<String> columns,
        List<List<Object>> rows,
        String visualization
) {
}
