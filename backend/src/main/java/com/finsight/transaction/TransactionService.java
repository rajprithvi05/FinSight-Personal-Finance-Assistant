package com.finsight.transaction;

import com.finsight.account.Account;
import com.finsight.account.AccountRepository;
import com.finsight.api.InvalidRequestException;
import com.finsight.api.ResourceNotFoundException;
import com.finsight.category.Category;
import com.finsight.category.CategoryRepository;
import com.finsight.common.TransactionType;
import com.finsight.user.User;
import com.finsight.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Set;
import java.util.UUID;

@Service
public class TransactionService {

    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("transactionDate", "amount", "type", "merchant", "createdAt");

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;

    public TransactionService(
            TransactionRepository transactionRepository,
            AccountRepository accountRepository,
            CategoryRepository categoryRepository,
            UserRepository userRepository
    ) {
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public Page<TransactionResponse> list(
            UUID userId,
            LocalDate from,
            LocalDate to,
            UUID categoryId,
            UUID accountId,
            TransactionType type,
            Pageable pageable
    ) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new InvalidRequestException("'from' date must be on or before 'to' date");
        }
        validateSort(pageable.getSort());

        Specification<Transaction> specification = (root, query, builder) -> {
            var predicates = new ArrayList<Predicate>();
            predicates.add(builder.equal(root.get("user").get("id"), userId));
            if (from != null) {
                predicates.add(builder.greaterThanOrEqualTo(root.get("transactionDate"), from));
            }
            if (to != null) {
                predicates.add(builder.lessThanOrEqualTo(root.get("transactionDate"), to));
            }
            if (categoryId != null) {
                predicates.add(builder.equal(root.get("category").get("id"), categoryId));
            }
            if (accountId != null) {
                predicates.add(builder.equal(root.get("account").get("id"), accountId));
            }
            if (type != null) {
                predicates.add(builder.equal(root.get("type"), type));
            }
            return builder.and(predicates.toArray(Predicate[]::new));
        };

        return transactionRepository.findAll(specification, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public TransactionResponse get(UUID userId, UUID transactionId) {
        return toResponse(findTransaction(userId, transactionId));
    }

    @Transactional
    public TransactionResponse create(UUID userId, TransactionRequest request) {
        Account account = findAccount(userId, request.accountId());
        Category category = findCategory(userId, request.categoryId());
        validateCategoryType(category, request.type());

        User user = userRepository.getReferenceById(userId);
        Transaction transaction = Transaction.create(
                user,
                account,
                category,
                request.type(),
                request.amount(),
                request.description(),
                request.merchant(),
                request.transactionDate()
        );
        return toResponse(transactionRepository.saveAndFlush(transaction));
    }

    @Transactional
    public TransactionResponse update(UUID userId, UUID transactionId, TransactionRequest request) {
        Transaction transaction = findTransaction(userId, transactionId);
        Account account = findAccount(userId, request.accountId());
        Category category = findCategory(userId, request.categoryId());
        validateCategoryType(category, request.type());

        transaction.update(
                account,
                category,
                request.type(),
                request.amount(),
                request.description(),
                request.merchant(),
                request.transactionDate()
        );
        return toResponse(transactionRepository.saveAndFlush(transaction));
    }

    @Transactional
    public void delete(UUID userId, UUID transactionId) {
        transactionRepository.delete(findTransaction(userId, transactionId));
    }

    private void validateSort(Sort sort) {
        for (Sort.Order order : sort) {
            if (!ALLOWED_SORT_FIELDS.contains(order.getProperty())) {
                throw new InvalidRequestException("Sorting by '" + order.getProperty() + "' is not supported");
            }
        }
    }

    private void validateCategoryType(Category category, TransactionType type) {
        if (category.getType() != type) {
            throw new InvalidRequestException("Transaction type must match the category type");
        }
    }

    private Account findAccount(UUID userId, UUID accountId) {
        return accountRepository.findByIdAndUser_Id(accountId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Account"));
    }

    private Category findCategory(UUID userId, UUID categoryId) {
        return categoryRepository.findByIdAndUser_Id(categoryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Category"));
    }

    private Transaction findTransaction(UUID userId, UUID transactionId) {
        return transactionRepository.findByIdAndUser_Id(transactionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction"));
    }

    private TransactionResponse toResponse(Transaction transaction) {
        return new TransactionResponse(
                transaction.getId(),
                transaction.getAccount().getId(),
                transaction.getAccount().getName(),
                transaction.getCategory().getId(),
                transaction.getCategory().getName(),
                transaction.getType(),
                transaction.getAmount(),
                transaction.getDescription(),
                transaction.getMerchant(),
                transaction.getTransactionDate(),
                transaction.getCreatedAt(),
                transaction.getUpdatedAt()
        );
    }
}
