package com.demo.todo.repository;

import com.demo.todo.entity.Task;
import com.demo.todo.entity.User;
import com.demo.todo.enums.TaskStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * 任务数据访问层
 */
@Repository
public interface TaskRepository extends JpaRepository<Task, UUID> {

    /**
     * 根据用户查找任务（分页）
     */
    Page<Task> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);

    /**
     * 根据用户和状态查找任务（分页）
     */
    Page<Task> findByUserAndStatusOrderByCreatedAtDesc(User user, TaskStatus status, Pageable pageable);

    /**
     * 根据用户和分类查找任务（分页）
     */
    @Query("SELECT t FROM Task t WHERE t.user = :user AND t.category.id = :categoryId ORDER BY t.createdAt DESC")
    Page<Task> findByUserAndCategoryId(@Param("user") User user, @Param("categoryId") UUID categoryId, Pageable pageable);

    /**
     * 根据用户查找任务（不分页）
     */
    List<Task> findByUserOrderByCreatedAtDesc(User user);

    /**
     * 根据用户ID和任务ID查找任务
     */
    Optional<Task> findByIdAndUser(UUID id, User user);

    /**
     * 统计用户任务数量
     */
    long countByUser(User user);

    /**
     * 根据状态统计用户任务数量
     */
    long countByUserAndStatus(User user, TaskStatus status);

    /**
     * 查找用户过期的任务
     */
    @Query("SELECT t FROM Task t WHERE t.user = :user AND t.dueDate < CURRENT_TIMESTAMP AND t.status != 'COMPLETED'")
    List<Task> findOverdueTasks(@Param("user") User user);

    /**
     * 根据标签查找任务
     */
    @Query("SELECT t FROM Task t JOIN t.tags tag WHERE t.user = :user AND tag IN :tags")
    List<Task> findByUserAndTagsIn(@Param("user") User user, @Param("tags") List<String> tags);

    /**
     * 根据用户和更新时间查找任务（用于增量同步）
     */
    @Query("SELECT t FROM Task t WHERE t.user = :user AND t.updatedAt > :lastSyncTime ORDER BY t.updatedAt DESC")
    List<Task> findByUserAndUpdatedAtAfter(@Param("user") User user, @Param("lastSyncTime") Timestamp lastSyncTime, Pageable pageable);

    /**
     * 根据用户和更新时间查找任务（不分页）
     */
    @Query("SELECT t FROM Task t WHERE t.user = :user AND t.updatedAt > :lastSyncTime ORDER BY t.updatedAt DESC")
    List<Task> findByUserAndUpdatedAtAfter(@Param("user") User user, @Param("lastSyncTime") Timestamp lastSyncTime);

    /**
     * 根据更新时间查找任务（全局，用于管理员同步）
     */
    @Query("SELECT t FROM Task t WHERE t.updatedAt > :lastSyncTime ORDER BY t.updatedAt DESC")
    List<Task> findByUpdatedAtAfter(@Param("lastSyncTime") Timestamp lastSyncTime, Pageable pageable);

    /**
     * 统计用户在指定时间后更新的任务数量
     */
    @Query("SELECT COUNT(t) FROM Task t WHERE t.user = :user AND t.updatedAt > :lastSyncTime")
    long countByUserAndUpdatedAtAfter(@Param("user") User user, @Param("lastSyncTime") Timestamp lastSyncTime);
}