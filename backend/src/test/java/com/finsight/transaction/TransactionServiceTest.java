package com.finsight.transaction;

import com.finsight.account.Account;
import com.finsight.account.AccountRepository;
import com.finsight.account.AccountType;
import com.finsight.api.InvalidRequestException;
import com.finsight.api.ResourceNotFoundException;
import com.finsight.category.Category;
import com.finsight.category.CategoryRepository;
import com.finsight.common.TransactionType;
import com.finsight.user.User;
import com.finsight.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TransactionServiceTest {

    @Mock
    private TransactionRepository transactionRepository;

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private TransactionService transactionService;

    @Test
    void refusesAccountThatDoesNotBelongToCurrentUser() {
        UUID userId = UUID.randomUUID();
        UUID accountId = UUID.randomUUID();
        when(accountRepository.findByIdAndUser_Id(accountId, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> transactionService.create(userId, request(accountId, UUID.randomUUID())))
                .isInstanceOf(ResourceNotFoundException.class);
        verifyNoInteractions(categoryRepository, userRepository, transactionRepository);
    }

    @Test
    void refusesTransactionTypeThatDoesNotMatchItsCategory() {
        UUID userId = UUID.randomUUID();
        UUID accountId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        User user = User.create("user@example.com", "hash");
        Account account = Account.create(user, "Everyday", AccountType.CHECKING, "USD");
        Category category = Category.create(user, "Salary", TransactionType.INCOME, false);
        when(accountRepository.findByIdAndUser_Id(accountId, userId)).thenReturn(Optional.of(account));
        when(categoryRepository.findByIdAndUser_Id(categoryId, userId)).thenReturn(Optional.of(category));

        assertThatThrownBy(() -> transactionService.create(userId, request(accountId, categoryId)))
                .isInstanceOf(InvalidRequestException.class);
        verifyNoInteractions(userRepository, transactionRepository);
    }

    @Test
    void rejectsUnsupportedSortPropertiesBeforeQuerying() {
        UUID userId = UUID.randomUUID();

        assertThatThrownBy(() -> transactionService.list(
                userId,
                null,
                null,
                null,
                null,
                null,
                PageRequest.of(0, 20, Sort.by("user.passwordHash"))
        )).isInstanceOf(InvalidRequestException.class);
        verifyNoInteractions(transactionRepository);
    }

    @Test
    void rejectsInvertedDateRangeBeforeQuerying() {
        UUID userId = UUID.randomUUID();

        assertThatThrownBy(() -> transactionService.list(
                userId,
                LocalDate.of(2026, 2, 1),
                LocalDate.of(2026, 1, 1),
                null,
                null,
                null,
                PageRequest.of(0, 20)
        )).isInstanceOf(InvalidRequestException.class);
        verifyNoInteractions(transactionRepository);
    }

    private TransactionRequest request(UUID accountId, UUID categoryId) {
        return new TransactionRequest(
                accountId,
                categoryId,
                TransactionType.EXPENSE,
                new BigDecimal("12.50"),
                null,
                null,
                LocalDate.of(2026, 1, 1)
        );
    }
}
