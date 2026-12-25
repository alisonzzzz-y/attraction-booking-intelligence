package com.yanzhang.attractionbooking.service;

import com.yanzhang.attractionbooking.aiexplanation.internal.AiUsageBudget;
import com.yanzhang.attractionbooking.repository.AiUsageRepository;
import java.time.Clock;
import java.time.YearMonth;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;

/** With no limit configured, or with the usage table unreachable, no model request is allowed. */
@Service
public class MonthlyAiUsageBudget implements AiUsageBudget {

    private static final Logger LOGGER = LoggerFactory.getLogger(MonthlyAiUsageBudget.class);

    private final AiUsageRepository repository;
    private final long monthlyTokenLimit;
    private final Clock clock;

    @Autowired
    public MonthlyAiUsageBudget(
            AiUsageRepository repository,
            @Value("${ai-explanation.monthly-token-limit}") long monthlyTokenLimit) {
        this(repository, monthlyTokenLimit, Clock.systemUTC());
    }

    MonthlyAiUsageBudget(AiUsageRepository repository, long monthlyTokenLimit, Clock clock) {
        this.repository = repository;
        this.monthlyTokenLimit = monthlyTokenLimit;
        this.clock = clock;
    }

    @Override
    public boolean isConfigured() {
        return monthlyTokenLimit > 0;
    }

    @Override
    public boolean reserve(long tokens) {
        if (tokens <= 0 || tokens > monthlyTokenLimit) {
            return false;
        }
        try {
            return repository.addWithinLimit(YearMonth.now(clock), tokens, monthlyTokenLimit);
        } catch (DataAccessException exception) {
            LOGGER.warn("Model request refused because the usage table could not be read");
            return false;
        }
    }

    @Override
    public void settle(long reservedTokens, long usedTokens) {
        try {
            repository.adjust(YearMonth.now(clock), usedTokens - reservedTokens);
        } catch (DataAccessException exception) {
            // The larger reservation stays in place, so the limit is still respected.
            LOGGER.warn("Model usage could not be settled; the reservation was kept");
        }
    }
}
