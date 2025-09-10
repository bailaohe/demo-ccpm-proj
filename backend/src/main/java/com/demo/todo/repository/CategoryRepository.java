package com.demo.todo.repository;

import com.demo.todo.entity.Category;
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
 * 分类数据访问层
 */
@Repository
public interface CategoryRepository extends JpaRepository<Category, UUID> {

    /**
     * 根据名称查找分类
     */
    Optional<Category> findByName(String name);

    /**
     * 检查分类名称是否存在
     */
    boolean existsByName(String name);

    /**
     * 根据创建时间排序获取所有分类
     */
    List<Category> findAllByOrderByCreatedAtAsc();

    /**
     * 根据更新时间查找分类（用于增量同步）
     */
    @Query("SELECT c FROM Category c WHERE c.updatedAt > :lastSyncTime ORDER BY c.updatedAt DESC")
    List<Category> findByUpdatedAtAfter(@Param("lastSyncTime") Timestamp lastSyncTime, Pageable pageable);

    /**
     * 根据更新时间查找分类（不分页）
     */
    @Query("SELECT c FROM Category c WHERE c.updatedAt > :lastSyncTime ORDER BY c.updatedAt DESC")
    List<Category> findByUpdatedAtAfter(@Param("lastSyncTime") Timestamp lastSyncTime);

    /**
     * 统计在指定时间后更新的分类数量
     */
    @Query("SELECT COUNT(c) FROM Category c WHERE c.updatedAt > :lastSyncTime")
    long countByUpdatedAtAfter(@Param("lastSyncTime") Timestamp lastSyncTime);
}