package com.finsight.assistant;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AssistantQueryRequest(
        @NotBlank @Size(max = 2000) String question
) {
}
