package com.demo.todo.service;

import com.demo.todo.dto.UserDto;
import com.demo.todo.entity.User;
import com.demo.todo.exception.ResourceNotFoundException;
import com.demo.todo.repository.UserRepository;
import com.demo.todo.util.DtoConverter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

/**
 * 用户服务
 */
@Service
@Transactional
public class UserService {

    @Autowired
    private UserRepository userRepository;

    /**
     * 根据ID获取用户
     */
    @Transactional(readOnly = true)
    public Optional<UserDto> getUserById(UUID id) {
        return userRepository.findById(id)
                .map(DtoConverter::toUserDto);
    }

    /**
     * 根据用户名获取用户
     */
    @Transactional(readOnly = true)
    public Optional<UserDto> getUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .map(DtoConverter::toUserDto);
    }

    /**
     * 更新用户信息
     */
    public UserDto updateUser(UUID userId, String email, String avatarUrl) {
        User user = userRepository.findById(userId)
                .orElseThrow(ResourceNotFoundException::user);

        if (email != null && !email.equals(user.getEmail())) {
            // 检查新邮箱是否已被使用
            if (userRepository.existsByEmail(email)) {
                throw new RuntimeException("邮箱已被使用");
            }
            user.setEmail(email);
        }

        if (avatarUrl != null) {
            user.setAvatarUrl(avatarUrl);
        }

        User savedUser = userRepository.save(user);
        return DtoConverter.toUserDto(savedUser);
    }

    /**
     * 删除用户
     */
    public void deleteUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(ResourceNotFoundException::user);
        
        userRepository.delete(user);
    }

    /**
     * 根据ID查找用户实体（内部使用）
     */
    @Transactional(readOnly = true)
    public Optional<User> findById(UUID id) {
        return userRepository.findById(id);
    }

    /**
     * 根据用户名查找用户实体（内部使用）
     */
    @Transactional(readOnly = true)
    public Optional<User> findByUsername(String username) {
        return userRepository.findByUsername(username);
    }
}