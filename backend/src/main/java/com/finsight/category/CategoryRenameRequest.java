package com.finsight.category;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryRenameRequest(
        @NotBlank @Size(max = 100) String name
) {
}
