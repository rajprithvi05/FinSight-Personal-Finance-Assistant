package com.finsight.assistant;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "app.query.datasource")
public record QueryDatabaseProperties(
        @NotBlank String url,
        @NotBlank String username,
        @NotBlank String password
) {
}
