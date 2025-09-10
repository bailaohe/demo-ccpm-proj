package com.demo.todo.repository;

import com.demo.todo.entity.User;
import com.demo.todo.entity.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

/**
 * 用户会话数据访问层
 */
@Repository
public interface UserSessionRepository extends JpaRepository<UserSession, String> {

    /**
     * 根据用户查找所有会话
     */
    List<UserSession> findByUser(User user);

    /**
     * 根据用户查找有效会话
     */
    @Query("SELECT s FROM UserSession s WHERE s.user = :user AND s.expiresAt > CURRENT_TIMESTAMP")
    List<UserSession> findValidSessionsByUser(@Param("user") User user);

    /**
     * 根据ID查找有效会话
     */
    @Query("SELECT s FROM UserSession s WHERE s.id = :id AND s.expiresAt > CURRENT_TIMESTAMP")
    Optional<UserSession> findValidSessionById(@Param("id") String id);

    /**
     * 删除用户的所有会话
     */
    void deleteByUser(User user);

    /**
     * 删除过期的会话
     */
    @Modifying
    @Query("DELETE FROM UserSession s WHERE s.expiresAt < :currentTime")
    int deleteExpiredSessions(@Param("currentTime") Timestamp currentTime);

    /**
     * 删除过期的会话（使用当前时间）
     */
    @Modifying
    @Query("DELETE FROM UserSession s WHERE s.expiresAt < CURRENT_TIMESTAMP")
    int deleteExpiredSessions();
}