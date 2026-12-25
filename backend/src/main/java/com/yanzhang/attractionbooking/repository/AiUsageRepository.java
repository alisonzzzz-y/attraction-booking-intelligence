package com.yanzhang.attractionbooking.repository;

import java.time.YearMonth;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class AiUsageRepository {

    private final JdbcTemplate jdbcTemplate;

    public AiUsageRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /** Adds the tokens only when the month stays within the limit. One statement, so it is atomic. */
    public boolean addWithinLimit(YearMonth month, long tokens, long monthlyLimit) {
        jdbcTemplate.update("INSERT IGNORE INTO ai_usage_monthly (usage_month) VALUES (?)", month.toString());
        return jdbcTemplate.update(
                        """
                        UPDATE ai_usage_monthly
                        SET model_calls = model_calls + 1, tokens = tokens + ?
                        WHERE usage_month = ? AND tokens + ? <= ?
                        """,
                        tokens,
                        month.toString(),
                        tokens,
                        monthlyLimit)
                == 1;
    }

    public void adjust(YearMonth month, long tokenDifference) {
        jdbcTemplate.update(
                "UPDATE ai_usage_monthly SET tokens = GREATEST(0, tokens + ?) WHERE usage_month = ?",
                tokenDifference,
                month.toString());
    }
}
