package com.finsight.transaction;

import com.finsight.account.Account;
import com.finsight.account.AccountRepository;
import com.finsight.api.InvalidRequestException;
import com.finsight.category.Category;
import com.finsight.category.CategoryRepository;
import com.finsight.common.TransactionType;
import com.finsight.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Locale;
import java.util.UUID;

@Service
public class TransactionCsvService {

    private static final int MAX_FILE_BYTES = 5 * 1024 * 1024;
    private static final int MAX_RECORDS = 1_000;
    private static final List<String> HEADERS = List.of(
            "transactionDate", "type", "amount", "categoryId", "accountId", "merchant", "description"
    );

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;

    public TransactionCsvService(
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
    public byte[] exportTransactions(UUID userId) {
        StringBuilder csv = new StringBuilder("\uFEFF");
        appendRecord(csv, HEADERS);
        for (Transaction transaction : transactionRepository.findAllByUser_IdOrderByTransactionDateDesc(userId)) {
            appendRecord(csv, List.of(
                    transaction.getTransactionDate().toString(),
                    transaction.getType().name(),
                    transaction.getAmount().toPlainString(),
                    transaction.getCategory().getId().toString(),
                    transaction.getAccount().getId().toString(),
                    safeSpreadsheetText(transaction.getMerchant()),
                    safeSpreadsheetText(transaction.getDescription())
            ));
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    @Transactional
    public CsvImportResponse importTransactions(UUID userId, byte[] contents) {
        if (contents == null || contents.length == 0 || contents.length > MAX_FILE_BYTES) {
            throw new InvalidRequestException("CSV file must be between 1 byte and 5 MB");
        }

        String csv = decodeUtf8(contents);
        boolean exportedByFinSight = csv.startsWith("\uFEFF");
        List<List<String>> records = parseCsv(csv);
        if (records.isEmpty() || !normalizeHeaders(records.get(0)).equals(HEADERS)) {
            throw new InvalidRequestException("CSV headers must be: " + String.join(",", HEADERS));
        }
        if (records.size() - 1 > MAX_RECORDS) {
            throw new InvalidRequestException("CSV files may contain at most 1000 transactions");
        }

        Map<UUID, Account> accounts = new HashMap<>();
        Map<UUID, Category> categories = new HashMap<>();
        List<Transaction> transactions = new ArrayList<>();
        for (int index = 1; index < records.size(); index++) {
            List<String> row = records.get(index);
            if (row.size() == 1 && row.get(0).isBlank()) {
                continue;
            }
            int rowNumber = index + 1;
            if (row.size() != HEADERS.size()) {
                throw invalidRow(rowNumber, "expected " + HEADERS.size() + " columns");
            }
            transactions.add(createTransaction(
                    userId,
                    row,
                    accounts,
                    categories,
                    rowNumber,
                    exportedByFinSight
            ));
        }

        transactionRepository.saveAll(transactions);
        transactionRepository.flush();
        return new CsvImportResponse(transactions.size());
    }

    private Transaction createTransaction(
            UUID userId,
            List<String> row,
            Map<UUID, Account> accounts,
            Map<UUID, Category> categories,
            int rowNumber,
            boolean exportedByFinSight
    ) {
        try {
            LocalDate transactionDate = LocalDate.parse(row.get(0).strip());
            TransactionType type = TransactionType.valueOf(row.get(1).strip().toUpperCase(Locale.ROOT));
            BigDecimal amount = new BigDecimal(row.get(2).strip());
            UUID categoryId = UUID.fromString(row.get(3).strip());
            UUID accountId = UUID.fromString(row.get(4).strip());
            String merchant = restoreSpreadsheetText(emptyToNull(row.get(5)), exportedByFinSight);
            String description = restoreSpreadsheetText(emptyToNull(row.get(6)), exportedByFinSight);

            if (amount.compareTo(new BigDecimal("0.01")) < 0
                    || amount.stripTrailingZeros().scale() > 2
                    || amount.precision() - amount.scale() > 12) {
                throw invalidRow(rowNumber, "amount must be positive with at most 2 decimal places");
            }
            if (merchant != null && merchant.length() > 200) {
                throw invalidRow(rowNumber, "merchant may not exceed 200 characters");
            }
            if (description != null && description.length() > 500) {
                throw invalidRow(rowNumber, "description may not exceed 500 characters");
            }

            Account account = accounts.computeIfAbsent(accountId, id ->
                    accountRepository.findByIdAndUser_Id(id, userId)
                            .orElseThrow(() -> invalidRow(rowNumber, "references an unavailable account")));
            Category category = categories.computeIfAbsent(categoryId, id ->
                    categoryRepository.findByIdAndUser_Id(id, userId)
                            .orElseThrow(() -> invalidRow(rowNumber, "references an unavailable category")));
            if (category.getType() != type) {
                throw invalidRow(rowNumber, "type must match the category type");
            }

            return Transaction.create(
                    userRepository.getReferenceById(userId),
                    account,
                    category,
                    type,
                    amount,
                    description,
                    merchant,
                    transactionDate
            );
        } catch (DateTimeParseException | IllegalArgumentException exception) {
            throw invalidRow(rowNumber, "contains an invalid date, type, amount, or identifier");
        }
    }

    private String decodeUtf8(byte[] contents) {
        try {
            return StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(contents))
                    .toString();
        } catch (CharacterCodingException exception) {
            throw new InvalidRequestException("CSV file must use UTF-8 encoding");
        }
    }

    private List<String> normalizeHeaders(List<String> headers) {
        List<String> normalized = new ArrayList<>(headers.size());
        for (int index = 0; index < headers.size(); index++) {
            String header = headers.get(index).strip();
            if (index == 0 && header.startsWith("\uFEFF")) {
                header = header.substring(1);
            }
            normalized.add(header);
        }
        return normalized;
    }

    private List<List<String>> parseCsv(String csv) {
        List<List<String>> records = new ArrayList<>();
        List<String> record = new ArrayList<>();
        StringBuilder field = new StringBuilder();
        boolean quoted = false;
        boolean closedQuote = false;

        for (int index = 0; index < csv.length(); index++) {
            char current = csv.charAt(index);
            if (quoted) {
                if (current == '"') {
                    if (index + 1 < csv.length() && csv.charAt(index + 1) == '"') {
                        field.append('"');
                        index++;
                    } else {
                        quoted = false;
                        closedQuote = true;
                    }
                } else {
                    field.append(current);
                }
                continue;
            }

            if (closedQuote && current != ',' && current != '\r' && current != '\n'
                    && !Character.isWhitespace(current)) {
                throw new InvalidRequestException("CSV contains an invalid quote");
            }
            if (current == '"') {
                if (field.length() == 0 && !closedQuote) {
                    quoted = true;
                } else {
                    throw new InvalidRequestException("CSV contains an invalid quote");
                }
            } else if (current == ',') {
                record.add(field.toString());
                field.setLength(0);
                closedQuote = false;
            } else if (current == '\r' || current == '\n') {
                if (current == '\r' && index + 1 < csv.length() && csv.charAt(index + 1) == '\n') {
                    index++;
                }
                record.add(field.toString());
                addRecord(records, record);
                record = new ArrayList<>();
                field.setLength(0);
                closedQuote = false;
            } else if (!closedQuote) {
                field.append(current);
            }
        }

        if (quoted) {
            throw new InvalidRequestException("CSV contains an unterminated quoted field");
        }
        if (!record.isEmpty() || field.length() > 0 || closedQuote) {
            record.add(field.toString());
            addRecord(records, record);
        }
        return records;
    }

    private void addRecord(List<List<String>> records, List<String> record) {
        if (!(record.size() == 1 && record.get(0).isBlank())) {
            records.add(List.copyOf(record));
        }
    }

    private void appendRecord(StringBuilder csv, List<String> fields) {
        for (int index = 0; index < fields.size(); index++) {
            if (index > 0) {
                csv.append(',');
            }
            String field = fields.get(index);
            boolean quote = field.contains(",") || field.contains("\"")
                    || field.contains("\r") || field.contains("\n");
            if (quote) {
                csv.append('"').append(field.replace("\"", "\"\"")).append('"');
            } else {
                csv.append(field);
            }
        }
        csv.append("\r\n");
    }

    private String safeSpreadsheetText(String value) {
        if (value == null || value.isEmpty()) {
            return "";
        }
        String firstMeaningfulCharacter = value.stripLeading();
        if (!firstMeaningfulCharacter.isEmpty()
                && "=+-@".indexOf(firstMeaningfulCharacter.charAt(0)) >= 0) {
            return "'" + value;
        }
        return value;
    }

    private String restoreSpreadsheetText(String value, boolean exportedByFinSight) {
        if (!exportedByFinSight || value == null || !value.startsWith("'")) {
            return value;
        }
        String text = value.substring(1).stripLeading();
        return !text.isEmpty() && "=+-@".indexOf(text.charAt(0)) >= 0
                ? value.substring(1)
                : value;
    }

    private String emptyToNull(String value) {
        return value.isEmpty() ? null : value;
    }

    private InvalidRequestException invalidRow(int rowNumber, String reason) {
        return new InvalidRequestException("CSV row " + rowNumber + " " + reason);
    }
}
