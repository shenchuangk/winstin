package com.kucun.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kucun.entity.*;
import com.kucun.repository.BancaiRepository;
import com.kucun.repository.CaizhiRepository;
import com.kucun.repository.ChanpinRepository;
import com.kucun.repository.DingdanRepository;
import com.kucun.repository.Dingdan_bancaiRepository;
import com.kucun.repository.JinhuoRepository;
import com.kucun.repository.MupiRepository;
import com.kucun.repository.UserRepository;
import com.kucun.repository.ZujianRepository;
import com.kucun.repository.KucunRepository;
import com.kucun.Service.DynamicRepositoryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * 板材服务类
 * 负责板材相关的业务逻辑处理，包括库存管理、订单板材管理、进货记录等
 */
@Service
@Transactional
public class BancaiService {

    private static final Logger logger = LoggerFactory.getLogger(BancaiService.class);

    // 进货操作类型常量
    private static final int OPERATION_TYPE_PURCHASE = 1;  // 采购入库
    private static final int OPERATION_TYPE_CONSUME = 2;   // 生产消耗
    private static final int OPERATION_TYPE_STOCK_IN = 3;  // 进货类型

    @Autowired
    private BancaiRepository bancaiRepository;

    @Autowired
    private MupiRepository mupiRepository;

    @Autowired
    private CaizhiRepository caizhiRepository;

    @Autowired
    private KucunRepository kucunRepository;
    
    @Autowired
    private DynamicRepositoryService repositoryService;
    
    @Autowired
    private Dingdan_bancaiRepository Dingdan_bancaiRepo;

    @Autowired
    private SoftDeleteService softDeleteService;


    /**
     * 更新库存并创建进货记录
     * @param kucunId 库存ID
     * @param shuliang 新的库存数量
     * @param userId 用户ID
     * @param text 备注信息
     */
    @Transactional
    public void updateKucunAndCreateJinhuo(Integer kucunId, Integer shuliang, Integer userId, String text) {
        validatePositiveNumber(shuliang, "数量不能小于0");
        
        Kucun kucun = findKucunById(kucunId);
        Integer oldShuliang = kucun.getShuliang();
        
        // 更新库存数量
        kucun.setShuliang(shuliang);
        kucunRepository.save(kucun);
        
        // 获取或创建未分配板材记录
        Dingdan_bancai unassigned = getOrCreateUnassignedBancai(kucun.getBancai(), shuliang);
        
        // 创建进货记录
        createJinhuoRecord(unassigned, shuliang - oldShuliang, userId, OPERATION_TYPE_STOCK_IN, text);
    }

    /**
     * 批量更新订单板材并创建进货记录
     * @param updates 更新数据列表
     * @param userId 用户ID
     * @param kucunId 库存ID
     */
    @Transactional
    public void batchUpdateDingdan_bancai(List<Map<String, Object>> updates, Integer userId, Integer kucunId) {
        Kucun kucun = findKucunById(kucunId);
        User user = findUserById(userId);
        Integer kucunTotal = kucun.getShuliang();

        // 验证更新后的总分配量不超过库存
        validateBatchUpdateQuantity(updates, kucun.getBancai(), kucunTotal);

        // 执行批量更新
        processBatchUpdates(updates, user);

        // 更新未分配板材记录
        updateUnassignedBancaiAfterBatch(kucun.getBancai(), kucunTotal);
    }

    /**
     * 按优先级规则逐级消耗dingdan_bancai记录
     * @param bancaiId 板材ID
     * @param shuliang 消耗数量
     * @param userId 用户ID
     * @param dingdanId 订单ID
     * @param chanpinId 产品ID
     * @param zujianId 组件ID
     * @return 是否消耗成功
     */
    @Transactional
    public boolean consumeDingdan_bancai(Integer bancaiId, Integer shuliang, Integer userId, 
                                       Integer dingdanId, Integer chanpinId, Integer zujianId) {
        // 获取相关实体
        Bancai bancai = findBancaiById(bancaiId);
        User user = findUserById(userId);
        
        // 检查库存是否充足
        Kucun kucun = kucunRepository.findByBancai(bancai);
        if (kucun == null || kucun.getShuliang() < shuliang) {
            return false;
        }
        
        // 获取可选的关联实体
        Dingdan dingdan = findOptionalEntity(Dingdan.class, dingdanId);
        Chanpin chanpin = findOptionalEntity(Chanpin.class, chanpinId);
        Zujian zujian = findOptionalEntity(Zujian.class, zujianId);
        
        // 按优先级消耗板材
        int remainingShuliang = consumeByPriority(bancai, shuliang, user, dingdan, chanpin, zujian);
        
        // 处理超额消耗
        if (remainingShuliang > 0) {
            handleExcessConsumption(bancai, remainingShuliang, user);
        }
        
        // 更新库存
        kucun.setShuliang(kucun.getShuliang() - shuliang);
        kucunRepository.save(kucun);
        
        return true;
    }
    
    // ==================== 私有辅助方法 ====================
    
    /**
     * 验证数字是否为正数
     */
    private void validatePositiveNumber(Integer number, String errorMessage) {
        if (number < 0) {
            throw new IllegalArgumentException(errorMessage);
        }
    }
    
    /**
     * 根据ID查找库存
     */
    private Kucun findKucunById(Integer kucunId) {
        return kucunRepository.findById(kucunId)
                .orElseThrow(() -> new IllegalArgumentException("库存不存在: " + kucunId));
    }
    
    /**
     * 根据ID查找板材
     */
    private Bancai findBancaiById(Integer bancaiId) {
        return bancaiRepository.findById(bancaiId)
                .orElseThrow(() -> new IllegalArgumentException("板材不存在: " + bancaiId));
    }
    
    /**
     * 根据ID查找用户
     */
    private User findUserById(Integer userId) {
        UserRepository userRepo = (UserRepository) repositoryService.getJpaRepository(User.class);
        return userRepo.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("用户不存在: " + userId));
    }
    
    /**
     * 查找可选实体（可能为null）
     */
    @SuppressWarnings("unchecked")
    private <T> T findOptionalEntity(Class<T> entityClass, Integer id) {
        if (id == null) return null;
        
        if (entityClass == Dingdan.class) {
            DingdanRepository repo = (DingdanRepository) repositoryService.getJpaRepository(entityClass);
            return (T) repo.findById(id).orElse(null);
        } else if (entityClass == Chanpin.class) {
            ChanpinRepository repo = (ChanpinRepository) repositoryService.getJpaRepository(entityClass);
            return (T) repo.findById(id).orElse(null);
        } else if (entityClass == Zujian.class) {
            ZujianRepository repo = (ZujianRepository) repositoryService.getJpaRepository(entityClass);
            return (T) repo.findById(id).orElse(null);
        }
        
        return null;
    }
    
    /**
     * 获取或创建未分配板材记录
     */
    private Dingdan_bancai getOrCreateUnassignedBancai(Bancai bancai, Integer totalShuliang) {
        List<Dingdan_bancai> unassignedList = Dingdan_bancaiRepo.findByBancaiAndDingdanIsNull(bancai);
        
        if (unassignedList.isEmpty()) {
            return createNewUnassignedBancai(bancai, totalShuliang);
        } else if (unassignedList.size() > 1) {
            return mergeUnassignedBancai(unassignedList, bancai, totalShuliang);
        } else {
            return updateExistingUnassignedBancai(unassignedList.get(0), bancai, totalShuliang);
        }
    }
    
    /**
     * 创建新的未分配板材记录
     */
    private Dingdan_bancai createNewUnassignedBancai(Bancai bancai, Integer totalShuliang) {
        Dingdan_bancai unassigned = new Dingdan_bancai();
        unassigned.setBancai(bancai);
        unassigned.setShuliang(calculateUnassignedQuantity(bancai, totalShuliang));
        return Dingdan_bancaiRepo.save(unassigned);
    }
    
    /**
     * 合并多个未分配板材记录
     */
    private Dingdan_bancai mergeUnassignedBancai(List<Dingdan_bancai> unassignedList, Bancai bancai, Integer totalShuliang) {
        Dingdan_bancai mainUnassigned = unassignedList.get(0);
        mainUnassigned.setShuliang(calculateUnassignedQuantity(bancai, totalShuliang));
        
        // 软删除其他记录
        for (int i = 1; i < unassignedList.size(); i++) {
            Dingdan_bancai toDelete = unassignedList.get(i);
            try {
                softDeleteService.softDelete("Dingdan_bancai", toDelete.getId());
                logger.debug("软删除未分配板材记录: {}", toDelete.getId());
            } catch (Exception e) {
                logger.error("软删除未分配板材记录失败: {} - {}", toDelete.getId(), e.getMessage());
                // 如果软删除失败，继续处理其他记录
            }
        }
        
        return Dingdan_bancaiRepo.save(mainUnassigned);
    }
    
    /**
     * 更新现有未分配板材记录
     */
    private Dingdan_bancai updateExistingUnassignedBancai(Dingdan_bancai unassigned, Bancai bancai, Integer totalShuliang) {
        unassigned.setShuliang(calculateUnassignedQuantity(bancai, totalShuliang));
        return Dingdan_bancaiRepo.save(unassigned);
    }
    
    /**
     * 计算未分配数量
     */
    private Integer calculateUnassignedQuantity(Bancai bancai, Integer totalShuliang) {
        List<Dingdan_bancai> allDingdan_bancai = Dingdan_bancaiRepo.findByBancai(bancai);
        int assignedSum = allDingdan_bancai.stream()
                .filter(db -> db.getDingdan() != null)
                .mapToInt(Dingdan_bancai::getShuliang)
                .sum();
        return totalShuliang - assignedSum;
    }
    
    /**
     * 创建进货记录
     */
    private void createJinhuoRecord(Dingdan_bancai Dingdan_bancai, Integer shuliang, Integer userId, 
                                   int operationType, String text) {
        JinhuoRepository jinhuoRepo = (JinhuoRepository) repositoryService.getJpaRepository("jinhuo");
        User user = findUserById(userId);
        
        Jinhuo jinhuo = new Jinhuo();
        jinhuo.setShuliang(shuliang);
        jinhuo.setDate(new Date());
        jinhuo.setUser(user);
        jinhuo.setDingdan_bancai(Dingdan_bancai);
        jinhuo.setTheTypeOfOperation(operationType);
        jinhuo.setText(text);
        jinhuoRepo.save(jinhuo);
    }
    
    /**
     * 验证批量更新数量
     */
    private void validateBatchUpdateQuantity(List<Map<String, Object>> updates, Bancai bancai, Integer kucunTotal) {
        List<Dingdan_bancai> allDingdan_bancai = Dingdan_bancaiRepo.findByBancai(bancai);
        int currentAssignedSum = allDingdan_bancai.stream()
                .filter(db -> db.getDingdan() != null)
                .mapToInt(Dingdan_bancai::getShuliang)
                .sum();

        int totalChange = updates.stream()
                .mapToInt(update -> (Integer) update.get("shuliang") - (Integer) update.get("originalShuliang"))
                .sum();

        int newAssignedSum = currentAssignedSum + totalChange;
        if (newAssignedSum > kucunTotal) {
            throw new IllegalStateException("更新后已分配总量超过库存总量: " + newAssignedSum + "/" + kucunTotal);
        }
    }
    
    /**
     * 处理批量更新
     */
    private void processBatchUpdates(List<Map<String, Object>> updates, User user) {
        for (Map<String, Object> update : updates) {
            Integer id = (Integer) update.get("id");
            Integer newShuliang = (Integer) update.get("shuliang");
            Integer originalShuliang = (Integer) update.get("originalShuliang");

            Dingdan_bancai Dingdan_bancai = Dingdan_bancaiRepo.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("订单板材不存在: " + id));

            if (!Dingdan_bancai.getShuliang().equals(originalShuliang)) {
                throw new IllegalStateException("数据已被修改，请刷新后重试");
            }

            // 更新数量
            Dingdan_bancai.setShuliang(newShuliang);
            Dingdan_bancaiRepo.save(Dingdan_bancai);

            // 创建进货记录
            createJinhuoRecordForBatch(Dingdan_bancai, newShuliang - originalShuliang, user);
        }
    }
    
    /**
     * 为批量更新创建进货记录
     */
    private void createJinhuoRecordForBatch(Dingdan_bancai Dingdan_bancai, Integer quantityChange, User user) {
        JinhuoRepository jinhuoRepo = (JinhuoRepository) repositoryService.getJpaRepository("jinhuo");
        
        Jinhuo jinhuo = new Jinhuo();
        jinhuo.setShuliang(quantityChange);
        jinhuo.setDate(new Date());
        jinhuo.setUser(user);
        jinhuo.setDingdan_bancai(Dingdan_bancai);
        jinhuo.setTheTypeOfOperation(OPERATION_TYPE_STOCK_IN);
        jinhuo.setText("批量更新: " + quantityChange);
        jinhuoRepo.save(jinhuo);
    }
    
    /**
     * 批量更新后更新未分配板材记录
     */
    private void updateUnassignedBancaiAfterBatch(Bancai bancai, Integer kucunTotal) {
        List<Dingdan_bancai> unassignedList = Dingdan_bancaiRepo.findByBancaiAndDingdanIsNull(bancai);
        int unassignedShuliang = calculateUnassignedQuantity(bancai, kucunTotal);

        if (unassignedList.isEmpty()) {
            if (unassignedShuliang > 0) {
                createNewUnassignedBancai(bancai, kucunTotal);
            }
        } else if (unassignedList.size() > 1) {
            mergeUnassignedBancai(unassignedList, bancai, kucunTotal);
        } else {
            Dingdan_bancai unassigned = unassignedList.get(0);
            unassigned.setShuliang(unassignedShuliang);
            Dingdan_bancaiRepo.save(unassigned);
        }
    }
    
    /**
     * 按优先级消耗板材
     */
    private int consumeByPriority(Bancai bancai, int shuliang, User user, 
                                 Dingdan dingdan, Chanpin chanpin, Zujian zujian) {
        int remainingShuliang = shuliang;
        List<Jinhuo> jinhuoRecords = new ArrayList<>();
        
        // 优先级1: 订单、产品、组件、板材均相同
        if (remainingShuliang > 0 && dingdan != null && chanpin != null && zujian != null) {
            List<Dingdan_bancai> candidates = Dingdan_bancaiRepo.findByDingdanAndChanpinAndZujianAndBancai(dingdan, chanpin, zujian, bancai);
            remainingShuliang = consumeFromCandidates(candidates, remainingShuliang, user, jinhuoRecords);
        }
        
        // 优先级2: 订单、产品、板材相同，组件为空
        if (remainingShuliang > 0 && dingdan != null && chanpin != null) {
            List<Dingdan_bancai> candidates = Dingdan_bancaiRepo.findByDingdanAndChanpinAndBancaiAndZujianIsNull(dingdan, chanpin, bancai);
            remainingShuliang = consumeFromCandidates(candidates, remainingShuliang, user, jinhuoRecords);
        }
        
        // 优先级3: 订单、板材相同，产品和组件为空
        if (remainingShuliang > 0 && dingdan != null) {
            List<Dingdan_bancai> candidates = Dingdan_bancaiRepo.findByDingdanAndBancaiAndChanpinIsNullAndZujianIsNull(dingdan, bancai);
            remainingShuliang = consumeFromCandidates(candidates, remainingShuliang, user, jinhuoRecords);
        }
        
        // 优先级4: 使用未分配的板材
        if (remainingShuliang > 0) {
            List<Dingdan_bancai> candidates = Dingdan_bancaiRepo.findByBancaiAndDingdanIsNull(bancai);
            remainingShuliang = consumeFromCandidates(candidates, remainingShuliang, user, jinhuoRecords);
        }
        
        // 保存所有进货记录
        saveJinhuoRecords(jinhuoRecords);
        
        return remainingShuliang;
    }
    
    /**
     * 从候选记录中消耗指定数量
     */
    private int consumeFromCandidates(List<Dingdan_bancai> candidates, int needConsume, User user, List<Jinhuo> jinhuoRecords) {
        for (Dingdan_bancai candidate : candidates) {
            if (needConsume <= 0) break;
            
            int availableShuliang = candidate.getShuliang();
            if (availableShuliang <= 0) continue;
            
            int consumeAmount = Math.min(needConsume, availableShuliang);
            
            // 更新候选记录数量
            int newShuliang = availableShuliang - consumeAmount;
            if (newShuliang > 0) {
                candidate.setShuliang(newShuliang);
                Dingdan_bancaiRepo.save(candidate);
            }
            
            // 创建进货记录
            Jinhuo jinhuo = createConsumeJinhuoRecord(candidate, -consumeAmount, user, "生产消耗");
            jinhuoRecords.add(jinhuo);
            
            needConsume -= consumeAmount;
        }
        
        return needConsume;
    }
    
    /**
     * 处理超额消耗
     */
    private void handleExcessConsumption(Bancai bancai, int remainingShuliang, User user) {
        Dingdan_bancai negativeRecord = new Dingdan_bancai();
        negativeRecord.setBancai(bancai);
        negativeRecord.setShuliang(-remainingShuliang);
        negativeRecord = Dingdan_bancaiRepo.save(negativeRecord);
        
        Jinhuo jinhuo = createConsumeJinhuoRecord(negativeRecord, -remainingShuliang, user, "生产消耗(超额)");
        saveJinhuoRecord(jinhuo);
    }
    
    /**
     * 创建消耗类型的进货记录
     */
    private Jinhuo createConsumeJinhuoRecord(Dingdan_bancai Dingdan_bancai, int shuliang, User user, String text) {
        Jinhuo jinhuo = new Jinhuo();
        jinhuo.setShuliang(shuliang);
        jinhuo.setDate(new Date());
        jinhuo.setUser(user);
        jinhuo.setDingdan_bancai(Dingdan_bancai);
        jinhuo.setTheTypeOfOperation(OPERATION_TYPE_CONSUME);
        jinhuo.setText(text);
        return jinhuo;
    }
    
    /**
     * 保存单个进货记录
     */
    private void saveJinhuoRecord(Jinhuo jinhuo) {
        JinhuoRepository jinhuoRepo = (JinhuoRepository) repositoryService.getJpaRepository(Jinhuo.class);
        jinhuoRepo.save(jinhuo);
    }
    
    /**
     * 保存多个进货记录
     */
    private void saveJinhuoRecords(List<Jinhuo> jinhuoRecords) {
        JinhuoRepository jinhuoRepo = (JinhuoRepository) repositoryService.getJpaRepository(Jinhuo.class);
        for (Jinhuo jinhuo : jinhuoRecords) {
            jinhuoRepo.save(jinhuo);
        }
    }

    /**
     * 创建订单板材采购记录
     * @param dingdanId 订单ID（可选）
     * @param chanpinId 产品ID（可选）
     * @param zujianId 组件ID（可选）
     * @param bancaiId 板材ID
     * @param shuliang 采购数量
     * @param userId 用户ID
     * @param text 备注信息
     */
    @Transactional
    public void createDingdan_bancaiPurchase(Integer dingdanId, Integer chanpinId, Integer zujianId,
                                          Integer bancaiId, Integer shuliang, Integer userId, String text) {
        // 验证基础数据
        Bancai bancai = findBancaiById(bancaiId);
        User user = findUserById(userId);
        
        // 获取相关实体
        Dingdan dingdan = findOptionalEntity(Dingdan.class, dingdanId);
        Chanpin chanpin = findOptionalEntity(Chanpin.class, chanpinId);
        Zujian zujian = findOptionalEntity(Zujian.class, zujianId);
        
        // 创建或更新订单板材记录
        Dingdan_bancai Dingdan_bancai = createOrUpdateDingdan_bancai(dingdan, chanpin, zujian, bancai, shuliang);
        
        // 更新库存
        Kucun kucun = updateOrCreateKucun(bancai, shuliang);
        
        // 创建进货记录
        createPurchaseJinhuoRecord(Dingdan_bancai, shuliang, user, text);
        
        // 更新未分配板材记录
        updateUnassignedBancai(bancai, kucun.getShuliang());
    }
    
    /**
     * 创建或更新订单板材记录
     */
    private Dingdan_bancai createOrUpdateDingdan_bancai(Dingdan dingdan, Chanpin chanpin, Zujian zujian, 
                                                     Bancai bancai, Integer shuliang) {
        List<Dingdan_bancai> existingRecords = findExistingDingdan_bancai(dingdan, chanpin, zujian, bancai);
        
        Dingdan_bancai Dingdan_bancai;
        if (!existingRecords.isEmpty()) {
            // 更新现有记录
            Dingdan_bancai = existingRecords.get(0);
            Dingdan_bancai.setShuliang(Dingdan_bancai.getShuliang() + shuliang);
        } else {
            // 创建新记录
            Dingdan_bancai = new Dingdan_bancai();
            Dingdan_bancai.setDingdan(dingdan);
            Dingdan_bancai.setChanpin(chanpin);
            Dingdan_bancai.setZujian(zujian);
            Dingdan_bancai.setBancai(bancai);
            Dingdan_bancai.setShuliang(shuliang);
        }
        
        return Dingdan_bancaiRepo.save(Dingdan_bancai);
    }
    
    /**
     * 查找现有的订单板材记录
     */
    private List<Dingdan_bancai> findExistingDingdan_bancai(Dingdan dingdan, Chanpin chanpin, Zujian zujian, Bancai bancai) {
        if (dingdan != null && chanpin != null && zujian != null) {
            return Dingdan_bancaiRepo.findByDingdanAndChanpinAndZujianAndBancai(dingdan, chanpin, zujian, bancai);
        } else if (dingdan != null && chanpin != null) {
            return Dingdan_bancaiRepo.findByDingdanAndChanpinAndBancaiAndZujianIsNull(dingdan, chanpin, bancai);
        } else if (dingdan != null) {
            return Dingdan_bancaiRepo.findByDingdanAndBancaiAndChanpinIsNullAndZujianIsNull(dingdan, bancai);
        }
        return new ArrayList<>();
    }
    
    /**
     * 更新或创建库存记录
     */
    private Kucun updateOrCreateKucun(Bancai bancai, Integer shuliang) {
        Kucun kucun = kucunRepository.findByBancai(bancai);
        if (kucun == null) {
            kucun = new Kucun();
            kucun.setBancai(bancai);
            kucun.setShuliang(shuliang);
        } else {
            kucun.setShuliang(kucun.getShuliang() + shuliang);
        }
        return kucunRepository.save(kucun);
    }
    
    /**
     * 创建采购进货记录
     */
    private void createPurchaseJinhuoRecord(Dingdan_bancai Dingdan_bancai, Integer shuliang, User user, String text) {
        JinhuoRepository jinhuoRepo = (JinhuoRepository) repositoryService.getJpaRepository(Jinhuo.class);
        
        Jinhuo jinhuo = new Jinhuo();
        jinhuo.setShuliang(shuliang);
        jinhuo.setDate(new Date());
        jinhuo.setUser(user);
        jinhuo.setDingdan_bancai(Dingdan_bancai);
        jinhuo.setTheTypeOfOperation(OPERATION_TYPE_PURCHASE);
        jinhuo.setText(text != null ? text : "订单板材采购");
        jinhuoRepo.save(jinhuo);
    }
    
    /**
     * 更新未分配板材记录
     * @param bancai 板材
     * @param totalKucun 总库存数量
     */
    private void updateUnassignedBancai(Bancai bancai, Integer totalKucun) {
        int unassignedShuliang = calculateUnassignedQuantity(bancai, totalKucun);
        List<Dingdan_bancai> unassignedList = Dingdan_bancaiRepo.findByBancaiAndDingdanIsNull(bancai);
        
        if (unassignedList.isEmpty() && unassignedShuliang > 0) {
            createNewUnassignedRecord(bancai, unassignedShuliang);
        } else if (unassignedList.size() == 1) {
            updateSingleUnassignedRecord(unassignedList.get(0), unassignedShuliang);
        } else if (unassignedList.size() > 1) {
            mergeMultipleUnassignedRecords(unassignedList, unassignedShuliang);
        }
    }
    
    /**
     * 创建新的未分配记录
     */
    private void createNewUnassignedRecord(Bancai bancai, int unassignedShuliang) {
        Dingdan_bancai unassigned = new Dingdan_bancai();
        unassigned.setBancai(bancai);
        unassigned.setShuliang(unassignedShuliang);
        Dingdan_bancaiRepo.save(unassigned);
    }
    
    /**
     * 更新单个未分配记录
     */
    private void updateSingleUnassignedRecord(Dingdan_bancai unassigned, int unassignedShuliang) {
        if (unassignedShuliang > 0) {
            unassigned.setShuliang(unassignedShuliang);
            Dingdan_bancaiRepo.save(unassigned);
        } else {
            // 软删除未分配记录
            try {
                softDeleteService.softDelete("Dingdan_bancai", unassigned.getId());
                logger.debug("软删除未分配板材记录: {}", unassigned.getId());
            } catch (Exception e) {
                logger.error("软删除未分配板材记录失败: {} - {}", unassigned.getId(), e.getMessage());
            }
        }
    }
    
    /**
     * 合并多个未分配记录
     */
    private void mergeMultipleUnassignedRecords(List<Dingdan_bancai> unassignedList, int unassignedShuliang) {
        Dingdan_bancai mainUnassigned = unassignedList.get(0);
        if (unassignedShuliang > 0) {
            mainUnassigned.setShuliang(unassignedShuliang);
            Dingdan_bancaiRepo.save(mainUnassigned);
        } else {
            // 软删除主记录
            try {
                softDeleteService.softDelete("Dingdan_bancai", mainUnassigned.getId());
                logger.debug("软删除主未分配板材记录: {}", mainUnassigned.getId());
            } catch (Exception e) {
                logger.error("软删除主未分配板材记录失败: {} - {}", mainUnassigned.getId(), e.getMessage());
            }
        }
        
        // 软删除其他未分配记录
        for (int i = 1; i < unassignedList.size(); i++) {
            Dingdan_bancai toDelete = unassignedList.get(i);
            try {
                softDeleteService.softDelete("Dingdan_bancai", toDelete.getId());
                logger.debug("软删除未分配板材记录: {}", toDelete.getId());
            } catch (Exception e) {
                logger.error("软删除未分配板材记录失败: {} - {}", toDelete.getId(), e.getMessage());
                // 继续处理其他记录
            }
        }
    }
}
