package com.demo.todo.repository;

import com.demo.todo.entity.Category;
import com.demo.todo.entity.Task;
import com.demo.todo.entity.User;
import com.demo.todo.enums.TaskStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * TaskRepository测试
 */
@DataJpaTest
@ActiveProfiles("test")
class TaskRepositoryTest {

    @Autowired
    private TestEntityManager entityManager;

    @Autowired
    private TaskRepository taskRepository;

    private User testUser;
    private User otherUser;
    private Category testCategory;

    @BeforeEach
    void setUp() {
        // 创建测试用户
        testUser = new User("testuser", "test@example.com", "hashedpassword");
        entityManager.persistAndFlush(testUser);

        otherUser = new User("otheruser", "other@example.com", "hashedpassword");
        entityManager.persistAndFlush(otherUser);

        // 创建测试分类
        testCategory = new Category("工作", "#FF0000", "work");
        entityManager.persistAndFlush(testCategory);
    }

    @Test
    void testFindByUserOrderByCreatedAtDesc() throws InterruptedException {
        // Given
        Task task1 = new Task("Task 1", testUser);
        Task task2 = new Task("Task 2", testUser);
        Task task3 = new Task("Task 3", otherUser); // 其他用户的任务
        
        entityManager.persistAndFlush(task1);
        Thread.sleep(10);
        entityManager.persistAndFlush(task2);
        entityManager.persistAndFlush(task3);

        // When
        Page<Task> result = taskRepository.findByUserOrderByCreatedAtDesc(testUser, PageRequest.of(0, 10));

        // Then
        assertThat(result.getContent()).hasSize(2);
        assertThat(result.getContent().get(0).getTitle()).isEqualTo("Task 2"); // 最新的在前
        assertThat(result.getContent().get(1).getTitle()).isEqualTo("Task 1");
    }

    @Test
    void testFindByUserAndStatusOrderByCreatedAtDesc() {
        // Given
        Task pendingTask = new Task("Pending Task", testUser);
        pendingTask.setStatus(TaskStatus.PENDING);
        
        Task completedTask = new Task("Completed Task", testUser);
        completedTask.setStatus(TaskStatus.COMPLETED);
        
        entityManager.persistAndFlush(pendingTask);
        entityManager.persistAndFlush(completedTask);

        // When
        Page<Task> pendingTasks = taskRepository.findByUserAndStatusOrderByCreatedAtDesc(
                testUser, TaskStatus.PENDING, PageRequest.of(0, 10));
        Page<Task> completedTasks = taskRepository.findByUserAndStatusOrderByCreatedAtDesc(
                testUser, TaskStatus.COMPLETED, PageRequest.of(0, 10));

        // Then
        assertThat(pendingTasks.getContent()).hasSize(1);
        assertThat(pendingTasks.getContent().get(0).getTitle()).isEqualTo("Pending Task");
        
        assertThat(completedTasks.getContent()).hasSize(1);
        assertThat(completedTasks.getContent().get(0).getTitle()).isEqualTo("Completed Task");
    }

    @Test
    void testFindByUserAndCategoryId() {
        // Given
        Task taskWithCategory = new Task("Task with Category", testUser);
        taskWithCategory.setCategory(testCategory);
        
        Task taskWithoutCategory = new Task("Task without Category", testUser);
        
        entityManager.persistAndFlush(taskWithCategory);
        entityManager.persistAndFlush(taskWithoutCategory);

        // When
        Page<Task> result = taskRepository.findByUserAndCategoryId(
                testUser, testCategory.getId(), PageRequest.of(0, 10));

        // Then
        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().get(0).getTitle()).isEqualTo("Task with Category");
        assertThat(result.getContent().get(0).getCategory().getName()).isEqualTo("工作");
    }

    @Test
    void testFindByIdAndUser() {
        // Given
        Task task = new Task("Test Task", testUser);
        entityManager.persistAndFlush(task);

        // When
        Optional<Task> found = taskRepository.findByIdAndUser(task.getId(), testUser);
        Optional<Task> notFound = taskRepository.findByIdAndUser(task.getId(), otherUser);

        // Then
        assertThat(found).isPresent();
        assertThat(found.get().getTitle()).isEqualTo("Test Task");
        assertThat(notFound).isEmpty();
    }

    @Test
    void testCountByUser() {
        // Given
        Task task1 = new Task("Task 1", testUser);
        Task task2 = new Task("Task 2", testUser);
        Task task3 = new Task("Task 3", otherUser);
        
        entityManager.persistAndFlush(task1);
        entityManager.persistAndFlush(task2);
        entityManager.persistAndFlush(task3);

        // When
        long count = taskRepository.countByUser(testUser);

        // Then
        assertThat(count).isEqualTo(2);
    }

    @Test
    void testCountByUserAndStatus() {
        // Given
        Task pendingTask = new Task("Pending Task", testUser);
        pendingTask.setStatus(TaskStatus.PENDING);
        
        Task completedTask = new Task("Completed Task", testUser);
        completedTask.setStatus(TaskStatus.COMPLETED);
        
        entityManager.persistAndFlush(pendingTask);
        entityManager.persistAndFlush(completedTask);

        // When
        long pendingCount = taskRepository.countByUserAndStatus(testUser, TaskStatus.PENDING);
        long completedCount = taskRepository.countByUserAndStatus(testUser, TaskStatus.COMPLETED);

        // Then
        assertThat(pendingCount).isEqualTo(1);
        assertThat(completedCount).isEqualTo(1);
    }

    @Test
    void testFindOverdueTasks() {
        // Given
        Task overdueTask = new Task("Overdue Task", testUser);
        overdueTask.setDueDate(Timestamp.valueOf(LocalDateTime.now().minusDays(1)));
        overdueTask.setStatus(TaskStatus.PENDING);
        
        Task futureTask = new Task("Future Task", testUser);
        futureTask.setDueDate(Timestamp.valueOf(LocalDateTime.now().plusDays(1)));
        futureTask.setStatus(TaskStatus.PENDING);
        
        Task completedOverdueTask = new Task("Completed Overdue Task", testUser);
        completedOverdueTask.setDueDate(Timestamp.valueOf(LocalDateTime.now().minusDays(1)));
        completedOverdueTask.setStatus(TaskStatus.COMPLETED);
        
        entityManager.persistAndFlush(overdueTask);
        entityManager.persistAndFlush(futureTask);
        entityManager.persistAndFlush(completedOverdueTask);

        // When
        List<Task> overdueTasks = taskRepository.findOverdueTasks(testUser);

        // Then
        assertThat(overdueTasks).hasSize(1);
        assertThat(overdueTasks.get(0).getTitle()).isEqualTo("Overdue Task");
    }

    @Test
    void testFindByUserAndTagsIn() {
        // Given
        Task task1 = new Task("Task 1", testUser);
        task1.setTags(Arrays.asList("work", "urgent"));
        
        Task task2 = new Task("Task 2", testUser);
        task2.setTags(Arrays.asList("personal", "hobby"));
        
        Task task3 = new Task("Task 3", testUser);
        task3.setTags(Arrays.asList("work", "meeting"));
        
        entityManager.persistAndFlush(task1);
        entityManager.persistAndFlush(task2);
        entityManager.persistAndFlush(task3);

        // When
        List<Task> workTasks = taskRepository.findByUserAndTagsIn(testUser, Arrays.asList("work"));
        List<Task> personalTasks = taskRepository.findByUserAndTagsIn(testUser, Arrays.asList("personal"));

        // Then
        assertThat(workTasks).hasSize(2);
        assertThat(workTasks).extracting(Task::getTitle).containsExactlyInAnyOrder("Task 1", "Task 3");
        
        assertThat(personalTasks).hasSize(1);
        assertThat(personalTasks.get(0).getTitle()).isEqualTo("Task 2");
    }
}