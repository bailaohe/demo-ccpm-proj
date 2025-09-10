package com.demo.todo.repository;

import com.demo.todo.entity.Category;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * CategoryRepository测试
 */
@DataJpaTest
@ActiveProfiles("test")
class CategoryRepositoryTest {

    @Autowired
    private TestEntityManager entityManager;

    @Autowired
    private CategoryRepository categoryRepository;

    @Test
    void testFindByName() {
        // Given
        Category category = new Category("工作", "#FF0000", "work");
        entityManager.persistAndFlush(category);

        // When
        Optional<Category> found = categoryRepository.findByName("工作");

        // Then
        assertThat(found).isPresent();
        assertThat(found.get().getName()).isEqualTo("工作");
        assertThat(found.get().getColor()).isEqualTo("#FF0000");
        assertThat(found.get().getIcon()).isEqualTo("work");
    }

    @Test
    void testFindByNameNotFound() {
        // When
        Optional<Category> found = categoryRepository.findByName("不存在的分类");

        // Then
        assertThat(found).isEmpty();
    }

    @Test
    void testExistsByName() {
        // Given
        Category category = new Category("工作", "#FF0000", "work");
        entityManager.persistAndFlush(category);

        // When & Then
        assertThat(categoryRepository.existsByName("工作")).isTrue();
        assertThat(categoryRepository.existsByName("不存在的分类")).isFalse();
    }

    @Test
    void testFindAllByOrderByCreatedAtAsc() throws InterruptedException {
        // Given
        Category category1 = new Category("工作", "#FF0000", "work");
        Category category2 = new Category("个人", "#00FF00", "personal");
        Category category3 = new Category("学习", "#0000FF", "study");
        
        entityManager.persistAndFlush(category1);
        Thread.sleep(10); // 确保创建时间不同
        entityManager.persistAndFlush(category2);
        Thread.sleep(10);
        entityManager.persistAndFlush(category3);

        // When
        List<Category> categories = categoryRepository.findAllByOrderByCreatedAtAsc();

        // Then
        assertThat(categories).hasSize(3);
        assertThat(categories.get(0).getName()).isEqualTo("工作");
        assertThat(categories.get(1).getName()).isEqualTo("个人");
        assertThat(categories.get(2).getName()).isEqualTo("学习");
    }

    @Test
    void testSaveAndRetrieve() {
        // Given
        Category category = new Category("测试分类", "#FFFF00", "test");

        // When
        Category saved = categoryRepository.save(category);
        entityManager.flush(); // 确保数据被持久化
        Optional<Category> retrieved = categoryRepository.findById(saved.getId());

        // Then
        assertThat(retrieved).isPresent();
        assertThat(retrieved.get().getName()).isEqualTo("测试分类");
        assertThat(retrieved.get().getColor()).isEqualTo("#FFFF00");
        assertThat(retrieved.get().getIcon()).isEqualTo("test");
        assertThat(retrieved.get().getCreatedAt()).isNotNull();
    }

    @Test
    void testUpdate() {
        // Given
        Category category = new Category("原始名称", "#FF0000", "original");
        entityManager.persistAndFlush(category);

        // When
        category.setName("更新后的名称");
        category.setColor("#00FF00");
        category.setIcon("updated");
        Category updated = categoryRepository.save(category);

        // Then
        assertThat(updated.getName()).isEqualTo("更新后的名称");
        assertThat(updated.getColor()).isEqualTo("#00FF00");
        assertThat(updated.getIcon()).isEqualTo("updated");
    }

    @Test
    void testDelete() {
        // Given
        Category category = new Category("待删除分类", "#FF0000", "delete");
        entityManager.persistAndFlush(category);
        
        // 确保数据已保存
        assertThat(categoryRepository.existsByName("待删除分类")).isTrue();

        // When
        categoryRepository.delete(category);
        entityManager.flush();

        // Then
        assertThat(categoryRepository.existsByName("待删除分类")).isFalse();
        assertThat(categoryRepository.findById(category.getId())).isEmpty();
    }
}