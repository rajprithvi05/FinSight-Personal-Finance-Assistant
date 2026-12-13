package com.finsight.transaction;

import com.finsight.account.Account;
import com.finsight.account.AccountRepository;
import com.finsight.account.AccountType;
import com.finsight.api.InvalidRequestException;
import com.finsight.category.Category;
import com.finsight.category.CategoryRepository;
import com.finsight.common.TransactionType;
import com.finsight.user.User;
import com.finsight.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TransactionCsvServiceTest {

    @Mock
    private TransactionRepository transactionRepository;

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private UserRepository userRepository;

    @Test
    void importsQuotedFieldsAndKeepsTheWholeBatchUserScoped() {
        User user = User.create("user@example.com", "hash");
        Account account = Account.create(user, "Checking", AccountType.CHECKING, "USD");
        Category category = Category.create(user, "Dining", TransactionType.EXPENSE, false);
        when(accountRepository.findByIdAndUser_Id(account.getId(), user.getId())).thenReturn(Optional.of(account));
        when(categoryRepository.findByIdAndUser_Id(category.getId(), user.getId()))
                .thenReturn(Optional.of(category));
        when(userRepository.getReferenceById(user.getId())).thenReturn(user);

        String csv = "\uFEFFtransactionDate,type,amount,categoryId,accountId,merchant,description\r\n"
                + "2026-01-03,EXPENSE,12.34," + category.getId() + "," + account.getId()
                + ",\"Cafe, \"\"Blue\"\"\",\"first line\nsecond line\"\r\n";
        TransactionCsvService service = service();

        CsvImportResponse response = service.importTransactions(user.getId(), csv.getBytes(StandardCharsets.UTF_8));

        assertThat(response.importedCount()).isEqualTo(1);
        @SuppressWarnings("unchecked")
        ArgumentCaptor<Iterable<Transaction>> importedTransactions = ArgumentCaptor.forClass(Iterable.class);
        verify(transactionRepository).saveAll(importedTransactions.capture());
        Transaction imported = importedTransactions.getValue().iterator().next();
        assertThat(imported.getUser().getId()).isEqualTo(user.getId());
        assertThat(imported.getType()).isEqualTo(TransactionType.EXPENSE);
        assertThat(imported.getAmount()).isEqualByComparingTo(new BigDecimal("12.34"));
        assertThat(imported.getMerchant()).isEqualTo("Cafe, \"Blue\"");
        assertThat(imported.getDescription()).isEqualTo("first line\nsecond line");
        verify(transactionRepository).flush();
    }

    @Test
    void rejectsRowsThatReferenceResourcesOutsideTheUserAndDoesNotSavePartialImports() {
        User user = User.create("user@example.com", "hash");
        String csv = "transactionDate,type,amount,categoryId,accountId,merchant,description\n"
                + "2026-01-03,EXPENSE,12.34," + UUID.randomUUID() + "," + UUID.randomUUID() + ",Cafe,\n";

        assertThatThrownBy(() -> service().importTransactions(user.getId(), csv.getBytes(StandardCharsets.UTF_8)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("CSV row 2");
        verify(transactionRepository, never()).saveAll(any());
    }

    @Test
    void exportsSpreadsheetSafeText() {
        User user = User.create("user@example.com", "hash");
        Account account = Account.create(user, "Checking", AccountType.CHECKING, "USD");
        Category category = Category.create(user, "Dining", TransactionType.EXPENSE, false);
        Transaction transaction = Transaction.create(
                user,
                account,
                category,
                TransactionType.EXPENSE,
                new BigDecimal("20.00"),
                "=1+1",
                null,
                LocalDate.of(2026, 1, 3)
        );
        when(transactionRepository.findAllByUser_IdOrderByTransactionDateDesc(user.getId()))
                .thenReturn(List.of(transaction));
        when(accountRepository.findByIdAndUser_Id(account.getId(), user.getId())).thenReturn(Optional.of(account));
        when(categoryRepository.findByIdAndUser_Id(category.getId(), user.getId()))
                .thenReturn(Optional.of(category));
        when(userRepository.getReferenceById(user.getId())).thenReturn(user);

        TransactionCsvService service = service();
        byte[] exported = service.exportTransactions(user.getId());
        String csv = new String(exported, StandardCharsets.UTF_8);

        assertThat(csv).contains(",'=1+1");
        service.importTransactions(user.getId(), exported);
        @SuppressWarnings("unchecked")
        ArgumentCaptor<Iterable<Transaction>> importedTransactions = ArgumentCaptor.forClass(Iterable.class);
        verify(transactionRepository).saveAll(importedTransactions.capture());
        assertThat(importedTransactions.getValue().iterator().next().getDescription()).isEqualTo("=1+1");
    }

    private TransactionCsvService service() {
        return new TransactionCsvService(
                transactionRepository,
                accountRepository,
                categoryRepository,
                userRepository
        );
    }
}
