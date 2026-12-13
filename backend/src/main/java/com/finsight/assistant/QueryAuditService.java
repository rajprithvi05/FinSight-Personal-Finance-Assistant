package com.finsight.assistant;

import com.finsight.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class QueryAuditService {

    private final QueryAuditRepository queryAuditRepository;
    private final UserRepository userRepository;

    public QueryAuditService(QueryAuditRepository queryAuditRepository, UserRepository userRepository) {
        this.queryAuditRepository = queryAuditRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void record(
            UUID userId,
            String question,
            String sql,
            String validationResult,
            long latencyMs
    ) {
        queryAuditRepository.saveAndFlush(QueryAudit.create(
                userRepository.getReferenceById(userId),
                question,
                sql,
                validationResult,
                latencyMs
        ));
    }
}
