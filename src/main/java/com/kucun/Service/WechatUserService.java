package com.kucun.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.kucun.entity.WechatUser;
import com.kucun.entity.User;
import com.kucun.repository.WechatUserRepository;
import com.kucun.repository.UserRepository;
import com.kucun.dto.WechatRegisterRequestDTO;
import java.util.List;
import java.util.Optional;
import java.util.Date;
import java.util.UUID;
import org.springframework.transaction.annotation.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class WechatUserService {

    private static final Logger logger = LoggerFactory.getLogger(WechatUserService.class);

    @Autowired
    private WechatUserRepository wechatUserRepository;
    
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private SoftDeleteService softDeleteService;

    public List<WechatUser> findAll() {
        return wechatUserRepository.findAll();
    }

    public Optional<WechatUser> findById(Integer id) {
        return wechatUserRepository.findById(id);
    }

    public WechatUser save(WechatUser wechatUser) {
        return wechatUserRepository.save(wechatUser);
    }

    /**
     * 软删除微信用户
     * @param id 微信用户ID
     * @return 是否删除成功
     */
    public boolean deleteById(Integer id) {
        try {
            logger.info("开始软删除微信用户: {}", id);
            boolean success = softDeleteService.softDelete("wechatuser", id);
            
            if (success) {
                logger.info("成功软删除微信用户: {}", id);
            } else {
                logger.warn("软删除微信用户失败: {}", id);
            }
            
            return success;
        } catch (Exception e) {
            logger.error("软删除微信用户异常: {} - {}", id, e.getMessage(), e);
            return false;
        }
    }

    /**
     * 恢复软删除的微信用户
     * @param id 微信用户ID
     * @return 是否恢复成功
     */
    public boolean restoreById(Integer id) {
        try {
            logger.info("开始恢复软删除的微信用户: {}", id);
            boolean success = softDeleteService.restore("wechatuser", id);
            
            if (success) {
                logger.info("成功恢复软删除的微信用户: {}", id);
            } else {
                logger.warn("恢复软删除的微信用户失败: {}", id);
            }
            
            return success;
        } catch (Exception e) {
            logger.error("恢复软删除的微信用户异常: {} - {}", id, e.getMessage(), e);
            return false;
        }
    }

    @Transactional
    public WechatUser registerWechatUser(WechatRegisterRequestDTO requestDTO) {
        try {
            // 检查openid是否已存在
            List<WechatUser> existingUsers = wechatUserRepository.findAll();
            for (WechatUser user : existingUsers) {
                if (requestDTO.getOpenid().equals(user.getOpenid())) {
                    throw new RuntimeException("该微信用户已注册");
                }
            }
            
            // 创建新的微信用户
            WechatUser wechatUser = new WechatUser();
            wechatUser.setOpenid(requestDTO.getOpenid());
            wechatUser.setSessionKey(requestDTO.getSessionKey());
            wechatUser.setNickname(requestDTO.getNickname());
            wechatUser.setAvatarUrl(requestDTO.getAvatarUrl());
            wechatUser.setPhoneNumber(requestDTO.getPhoneNumber());
            wechatUser.setCreateTime(new Date());
            wechatUser.setStatus(0); // 待审核状态
            wechatUser.setLastUpdated(new Date());
            
            return wechatUserRepository.save(wechatUser);
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("微信用户注册失败: " + e.getMessage());
        }
    }
    
    // 根据openid查找用户
    public WechatUser findByOpenid(String openid) {
        List<WechatUser> users = wechatUserRepository.findAll();
        return users.stream()
                .filter(user -> openid.equals(user.getOpenid()))
                .findFirst()
                .orElse(null);
    }
    
    // 检查openid是否存在
    public boolean existsByOpenid(String openid) {
        return findByOpenid(openid) != null;
    }
    
    // 获取待审核的用户列表
    public List<WechatUser> findPendingUsers() {
        List<WechatUser> allUsers = wechatUserRepository.findAll();
        return allUsers.stream()
                .filter(user -> user.getStatus() == 0)
                .collect(java.util.stream.Collectors.toList());
    }
    
    // 审核通过，创建系统用户
    @Transactional
    public User approveWechatUser(Integer wechatUserId) {
        try {
            Optional<WechatUser> wechatUserOpt = wechatUserRepository.findById(wechatUserId);
            if (!wechatUserOpt.isPresent()) {
                throw new RuntimeException("微信用户不存在");
            }
            
            WechatUser wechatUser = wechatUserOpt.get();
            if (wechatUser.getStatus() != 0) {
                throw new RuntimeException("该用户已处理过审核");
            }
            
            // 创建系统用户
            User user = new User();
            user.setName(wechatUser.getNickname());
            user.setAndy(wechatUser.getOpenid()); // 使用openid作为账号
            user.setPass(UUID.randomUUID().toString().substring(0, 8)); // 生成随机密码
            user.setRole(0); // 默认角色
            user.setIncumbency(1); // 在职
            user.setLastUpdated(new Date());
            
            User savedUser = userRepository.save(user);
            
            // 更新微信用户状态
            wechatUser.setStatus(1); // 审核通过
            wechatUser.setUserId(Long.valueOf(savedUser.getId()));
            wechatUser.setLastUpdated(new Date());
            wechatUserRepository.save(wechatUser);
            
            return savedUser;
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("审核微信用户失败: " + e.getMessage());
        }
    }
    
    // 拒绝审核
    @Transactional
    public void rejectWechatUser(Integer wechatUserId, String reason) {
        try {
            Optional<WechatUser> wechatUserOpt = wechatUserRepository.findById(wechatUserId);
            if (!wechatUserOpt.isPresent()) {
                throw new RuntimeException("微信用户不存在");
            }
            
            WechatUser wechatUser = wechatUserOpt.get();
            wechatUser.setStatus(2); // 审核拒绝
            wechatUser.setLastUpdated(new Date());
            wechatUserRepository.save(wechatUser);
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("拒绝审核失败: " + e.getMessage());
        }
    }
    
    // 根据关联的系统用户ID查找微信用户
    public WechatUser findByUserId(Long userId) {
        List<WechatUser> users = wechatUserRepository.findAll();
        return users.stream()
                .filter(user -> userId.equals(user.getUserId()))
                .findFirst()
                .orElse(null);
    }
    
    // 更新微信用户信息
    @Transactional
    public WechatUser updateWechatUser(Integer id, WechatUser updatedUser) {
        try {
            Optional<WechatUser> existingOpt = wechatUserRepository.findById(id);
            if (!existingOpt.isPresent()) {
                throw new RuntimeException("微信用户不存在");
            }
            
            WechatUser existing = existingOpt.get();
            existing.setNickname(updatedUser.getNickname());
            existing.setAvatarUrl(updatedUser.getAvatarUrl());
            existing.setPhoneNumber(updatedUser.getPhoneNumber());
            existing.setLastUpdated(new Date());
            
            return wechatUserRepository.save(existing);
        } catch (Exception e) {
            e.printStackTrace();
            throw new RuntimeException("更新微信用户信息失败: " + e.getMessage());
        }
    }
}