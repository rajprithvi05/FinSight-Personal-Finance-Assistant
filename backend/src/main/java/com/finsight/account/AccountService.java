package com.finsight.account;

import com.finsight.api.ResourceConflictException;
import com.finsight.api.ResourceNotFoundException;
import com.finsight.transaction.TransactionRepository;
import com.finsight.user.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public AccountService(
            AccountRepository accountRepository,
            TransactionRepository transactionRepository,
            UserRepository userRepository
    ) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> list(UUID userId) {
        return accountRepository.findAllByUser_IdOrderByNameAsc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AccountResponse get(UUID userId, UUID accountId) {
        return toResponse(findAccount(userId, accountId));
    }

    @Transactional
    public AccountResponse create(UUID userId, AccountRequest request) {
        if (accountRepository.existsByUser_IdAndNameIgnoreCase(userId, request.name().trim())) {
            throw new ResourceConflictException("An account with this name already exists");
        }

        Account account = Account.create(
                userRepository.getReferenceById(userId),
                request.name().trim(),
                request.type(),
                request.currency()
        );
        try {
            return toResponse(accountRepository.saveAndFlush(account));
        } catch (DataIntegrityViolationException exception) {
            throw new ResourceConflictException("An account with this name already exists");
        }
    }

    @Transactional
    public AccountResponse update(UUID userId, UUID accountId, AccountRequest request) {
        Account account = findAccount(userId, accountId);
        String name = request.name().trim();
        if (accountRepository.existsByUser_IdAndNameIgnoreCaseAndIdNot(userId, name, accountId)) {
            throw new ResourceConflictException("An account with this name already exists");
        }
        if (!account.getCurrency().equals(request.currency())
                && transactionRepository.existsByAccount_IdAndUser_Id(accountId, userId)) {
            throw new ResourceConflictException("Account currency cannot change after transactions are recorded");
        }

        account.update(name, request.type(), request.currency());
        try {
            return toResponse(accountRepository.saveAndFlush(account));
        } catch (DataIntegrityViolationException exception) {
            throw new ResourceConflictException("Account update conflicts with existing data");
        }
    }

    @Transactional
    public void delete(UUID userId, UUID accountId) {
        Account account = findAccount(userId, accountId);
        if (transactionRepository.existsByAccount_IdAndUser_Id(accountId, userId)) {
            throw new ResourceConflictException("Account cannot be deleted while it has transactions");
        }
        accountRepository.delete(account);
    }

    private Account findAccount(UUID userId, UUID accountId) {
        return accountRepository.findByIdAndUser_Id(accountId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Account"));
    }

    private AccountResponse toResponse(Account account) {
        return new AccountResponse(
                account.getId(),
                account.getName(),
                account.getType(),
                account.getCurrency(),
                account.getCreatedAt(),
                account.getUpdatedAt()
        );
    }
}
