package com.finsight.category;

import com.finsight.api.ResourceConflictException;
import com.finsight.api.ResourceNotFoundException;
import com.finsight.common.TransactionType;
import com.finsight.transaction.TransactionRepository;
import com.finsight.user.User;
import com.finsight.user.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class CategoryService {

    private static final List<DefaultCategory> DEFAULT_CATEGORIES = List.of(
            new DefaultCategory("Salary", TransactionType.INCOME),
            new DefaultCategory("Freelance", TransactionType.INCOME),
            new DefaultCategory("Investments", TransactionType.INCOME),
            new DefaultCategory("Other income", TransactionType.INCOME),
            new DefaultCategory("Food & Dining", TransactionType.EXPENSE),
            new DefaultCategory("Transportation", TransactionType.EXPENSE),
            new DefaultCategory("Housing", TransactionType.EXPENSE),
            new DefaultCategory("Utilities", TransactionType.EXPENSE),
            new DefaultCategory("Shopping", TransactionType.EXPENSE),
            new DefaultCategory("Health", TransactionType.EXPENSE),
            new DefaultCategory("Entertainment", TransactionType.EXPENSE),
            new DefaultCategory("Education", TransactionType.EXPENSE),
            new DefaultCategory("Travel", TransactionType.EXPENSE),
            new DefaultCategory("Other expense", TransactionType.EXPENSE)
    );

    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public CategoryService(
            CategoryRepository categoryRepository,
            TransactionRepository transactionRepository,
            UserRepository userRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void seedDefaultCategories(User user) {
        List<Category> categories = DEFAULT_CATEGORIES.stream()
                .map(defaultCategory -> Category.create(
                        user,
                        defaultCategory.name(),
                        defaultCategory.type(),
                        true
                ))
                .toList();
        categoryRepository.saveAll(categories);
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> list(UUID userId, TransactionType type) {
        List<Category> categories = type == null
                ? categoryRepository.findAllByUser_IdOrderByTypeAscNameAsc(userId)
                : categoryRepository.findAllByUser_IdAndTypeOrderByNameAsc(userId, type);
        return categories.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse get(UUID userId, UUID categoryId) {
        return toResponse(findCategory(userId, categoryId));
    }

    @Transactional
    public CategoryResponse create(UUID userId, CategoryRequest request) {
        String name = request.name().trim();
        if (categoryRepository.existsByUser_IdAndNameIgnoreCaseAndType(userId, name, request.type())) {
            throw new ResourceConflictException("A category with this name and type already exists");
        }
        Category category = Category.create(
                userRepository.getReferenceById(userId),
                name,
                request.type(),
                false
        );
        try {
            return toResponse(categoryRepository.saveAndFlush(category));
        } catch (DataIntegrityViolationException exception) {
            throw new ResourceConflictException("A category with this name and type already exists");
        }
    }

    @Transactional
    public CategoryResponse rename(UUID userId, UUID categoryId, CategoryRenameRequest request) {
        Category category = findCategory(userId, categoryId);
        String name = request.name().trim();
        if (categoryRepository.existsByUser_IdAndNameIgnoreCaseAndTypeAndIdNot(
                userId,
                name,
                category.getType(),
                categoryId
        )) {
            throw new ResourceConflictException("A category with this name and type already exists");
        }
        category.rename(name);
        try {
            return toResponse(categoryRepository.saveAndFlush(category));
        } catch (DataIntegrityViolationException exception) {
            throw new ResourceConflictException("Category update conflicts with existing data");
        }
    }

    @Transactional
    public void delete(UUID userId, UUID categoryId) {
        Category category = findCategory(userId, categoryId);
        if (category.isDefaultCategory()) {
            throw new ResourceConflictException("Default categories cannot be deleted");
        }
        if (transactionRepository.existsByCategory_IdAndUser_Id(categoryId, userId)) {
            throw new ResourceConflictException("Category cannot be deleted while it has transactions");
        }
        categoryRepository.delete(category);
    }

    private Category findCategory(UUID userId, UUID categoryId) {
        return categoryRepository.findByIdAndUser_Id(categoryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Category"));
    }

    private CategoryResponse toResponse(Category category) {
        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getType(),
                category.isDefaultCategory(),
                category.getCreatedAt()
        );
    }

    private record DefaultCategory(String name, TransactionType type) {
    }
}
