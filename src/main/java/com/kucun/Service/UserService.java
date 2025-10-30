package com.kucun.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.kucun.entity.User;
import com.kucun.repository.UserRepository;
import java.util.List;
import java.util.Optional;
import java.util.Date;
import org.springframework.transaction.annotation.Transactional;
import org.mindrot.jbcrypt.BCrypt;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class UserService {

    private static final Logger logger = LoggerFactory.getLogger(UserService.class);

    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private SoftDeleteService softDeleteService;

    public List<User> findAll() {
        return userRepository.findAll();
    }

    public Optional<User> findById(Integer id) {
        return userRepository.findById(id);
    }

    public User save(User user) {
        return userRepository.save(user);
    }

    /**
     * 软删除用户
     * @param id 用户ID
     * @return 是否删除成功
     */
    public boolean deleteById(Integer id) {
        try {
            logger.info("开始软删除用户: {}", id);
            
            // 检查用户是否存在
            Optional<User> userOpt = findById(id);
            if (!userOpt.isPresent()) {
                logger.warn("用户不存在: {}", id);
                return false;
            }
            
            User user = userOpt.get();
            logger.info("准备软删除用户: {} ({})", user.getName(), user.getAndy());
            
            boolean success = softDeleteService.softDelete("user", id);
            
            if (success) {
                logger.info("成功软删除用户: {} ({})", user.getName(), user.getAndy());
            } else {
                logger.warn("软删除用户失败: {}", id);
            }
            
            return success;
        } catch (Exception e) {
            logger.error("软删除用户异常: {} - {}", id, e.getMessage(), e);
            return false;
        }
    }

    /**
     * 恢复软删除的用户
     * @param id 用户ID
     * @return 是否恢复成功
     */
    public boolean restoreById(Integer id) {
        try {
            logger.info("开始恢复软删除的用户: {}", id);
            boolean success = softDeleteService.restore("user", id);
            
            if (success) {
                logger.info("成功恢复软删除的用户: {}", id);
            } else {
                logger.warn("恢复软删除的用户失败: {}", id);
            }
            
            return success;
        } catch (Exception e) {
            logger.error("恢复软删除的用户异常: {} - {}", id, e.getMessage(), e);
            return false;
        }
    }

    public User findByAndy(String andy) {
        return userRepository.findByAndy(andy);
    }

    public User LoginUser(String andy, String pass) {
        try {
            User user = findByAndy(andy);
            if (user != null) {
                // 检查用户是否在职
                if (user.getIncumbency() != 0) {
                    throw new RuntimeException("用户已离职，无法登录");
                }
                
                // 验证密码（支持明文和BCrypt加密）
                if (isPasswordValid(pass, user.getPass())) {
                    // 更新最后登录时间和最后更新时间
                    Date now = new Date();
                    user.setLastLoginTime(now);
                    user.setLastUpdated(now);
                    userRepository.save(user);
                    return user;
                }
            }
            return null;
        } catch (Exception e) {
            logger.error("登录失败: {}", e.getMessage(), e);
            throw new RuntimeException("登录失败: " + e.getMessage());
        }
    }

    public User GetUsers(String andy, String pass) {
        return userRepository.GetUsers(andy, pass);
    }
    
    // 密码验证方法（支持明文和BCrypt）
    private boolean isPasswordValid(String plainPassword, String hashedPassword) {
        try {
            // 尝试BCrypt验证
            if (hashedPassword.startsWith("$2a$") || hashedPassword.startsWith("$2b$") || hashedPassword.startsWith("$2y$")) {
                return BCrypt.checkpw(plainPassword, hashedPassword);
            } else {
                // 明文密码比较
                return plainPassword.equals(hashedPassword);
            }
        } catch (Exception e) {
            // 如果BCrypt验证失败，尝试明文比较
            return plainPassword.equals(hashedPassword);
        }
    }
    
    // 创建用户（密码加密）
    @Transactional
    public User createUser(String name, String andy, String pass, int role) {
        try {
            // 检查用户名是否已存在
            if (findByAndy(andy) != null) {
                throw new RuntimeException("用户名已存在: " + andy);
            }
            
            User user = new User();
            user.setName(name);
            user.setAndy(andy);
            user.setPass(BCrypt.hashpw(pass, BCrypt.gensalt())); // 加密密码
            user.setRole(role);
            user.setIncumbency(1); // 默认在职
            user.setLastUpdated(new Date());
            
            return userRepository.save(user);
        } catch (Exception e) {
            logger.error("创建用户失败: {}", e.getMessage(), e);
            throw new RuntimeException("创建用户失败: " + e.getMessage());
        }
    }
    
    // 更新用户密码
    @Transactional
    public void updatePassword(Integer userId, String oldPassword, String newPassword) {
        try {
            Optional<User> userOpt = findById(userId);
            if (!userOpt.isPresent()) {
                throw new RuntimeException("用户不存在");
            }
            
            User user = userOpt.get();
            
            // 验证旧密码
            if (!isPasswordValid(oldPassword, user.getPass())) {
                throw new RuntimeException("原密码错误");
            }
            
            // 设置新密码
            user.setPass(BCrypt.hashpw(newPassword, BCrypt.gensalt()));
            user.setLastUpdated(new Date());
            userRepository.save(user);
        } catch (Exception e) {
            logger.error("更新密码失败: {}", e.getMessage(), e);
            throw new RuntimeException("更新密码失败: " + e.getMessage());
        }
    }
    
    // 重置用户密码（管理员功能）
    @Transactional
    public String resetPassword(Integer userId) {
        try {
            Optional<User> userOpt = findById(userId);
            if (!userOpt.isPresent()) {
                throw new RuntimeException("用户不存在");
            }
            
            User user = userOpt.get();
            String newPassword = generateRandomPassword();
            user.setPass(BCrypt.hashpw(newPassword, BCrypt.gensalt()));
            user.setLastUpdated(new Date());
            userRepository.save(user);
            
            return newPassword;
        } catch (Exception e) {
            logger.error("重置密码失败: {}", e.getMessage(), e);
            throw new RuntimeException("重置密码失败: " + e.getMessage());
        }
    }
    
    // 生成随机密码
    private String generateRandomPassword() {
        return java.util.UUID.randomUUID().toString().substring(0, 8);
    }
    
    // 更新用户状态
    @Transactional
    public void updateUserStatus(Integer userId, int incumbency) {
        try {
            Optional<User> userOpt = findById(userId);
            if (!userOpt.isPresent()) {
                throw new RuntimeException("用户不存在");
            }
            
            User user = userOpt.get();
            user.setIncumbency(incumbency);
            user.setLastUpdated(new Date());
            userRepository.save(user);
        } catch (Exception e) {
            logger.error("更新用户状态失败: {}", e.getMessage(), e);
            throw new RuntimeException("更新用户状态失败: " + e.getMessage());
        }
    }
    
    // 更新用户角色
    @Transactional
    public void updateUserRole(Integer userId, int role) {
        try {
            Optional<User> userOpt = findById(userId);
            if (!userOpt.isPresent()) {
                throw new RuntimeException("用户不存在");
            }
            
            User user = userOpt.get();
            user.setRole(role);
            user.setLastUpdated(new Date());
            userRepository.save(user);
        } catch (Exception e) {
            logger.error("更新用户角色失败: {}", e.getMessage(), e);
            throw new RuntimeException("更新用户角色失败: " + e.getMessage());
        }
    }
    
    // 获取在职用户列表
    public List<User> findActiveUsers() {
        List<User> allUsers = findAll();
        return allUsers.stream()
                .filter(user -> user.getIncumbency() == 1)
                .collect(java.util.stream.Collectors.toList());
    }
    
    // 根据角色查找用户
    public List<User> findByRole(int role) {
        List<User> allUsers = findAll();
        return allUsers.stream()
                .filter(user -> user.getRole() == role)
                .collect(java.util.stream.Collectors.toList());
    }
    
    // 用户信息验证
    public boolean validateUser(User user) {
        if (user == null) return false;
        if (user.getName() == null || user.getName().trim().isEmpty()) return false;
        if (user.getAndy() == null || user.getAndy().trim().isEmpty()) return false;
        if (user.getPass() == null || user.getPass().trim().isEmpty()) return false;
        return true;
    }
}