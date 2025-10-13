# 确认提交采购信息弹窗功能说明

## 概述

本功能为库存管理系统添加了一个确认提交采购信息的自定义弹窗，在用户提交采购订单前显示详细的订单信息供用户确认，提高数据准确性和用户体验。

## 功能特点

### 1. 详细信息展示
- **订单信息**：显示订单编号和下单日期
- **产品信息**：显示产品编号
- **组件信息**：显示组件名称和相关信息
- **板材信息**：显示完整的板材规格（厚度、材质、木皮等）
- **采购数量**：显示用户输入的采购数量
- **预估金额**：根据历史数据预估采购金额
- **提交时间**：显示当前提交时间
- **操作员**：显示当前登录用户

### 2. 交互功能
- **备注填写**：用户可以添加特殊要求或说明
- **确认提交**：二次确认后正式提交采购订单
- **取消操作**：可以取消提交，返回修改
- **表单验证**：确保必要信息完整

### 3. 用户体验
- **美观界面**：采用Bootstrap样式，界面美观统一
- **动画效果**：平滑的打开/关闭动画
- **响应式设计**：适配不同屏幕尺寸
- **消息提示**：使用SweetAlert2提供友好的提示信息

## 文件结构

```
src/main/webapp/
├── components/
│   └── modal-registry/
│       └── modals/
│           └── purchase-confirm-modal.js    # 确认弹窗配置文件
├── js/
│   └── tianjia.js                          # 修改后的主页面逻辑
├── test-purchase-confirm.html              # 功能测试页面
└── PURCHASE_CONFIRM_MODAL_README.md        # 本说明文档
```

## 使用方法

### 1. 在主页面中使用

在 `tianjia.js` 中，原来的直接提交逻辑已被替换为显示确认弹窗：

```javascript
// 原来的直接提交
await dataManager.addEntity('dingdan_bancai', orderData);

// 现在的确认弹窗
$modal[0].setModalName('purchase-confirm-modal', orderData).then((result) => {
    console.log('确认弹窗结果:', result);
}).catch((error) => {
    console.error('确认弹窗出错:', error);
});
```

### 2. 在其他页面中使用

```javascript
// 获取弹窗组件
const modal = document.querySelector('custom-form-modal');

// 准备订单数据
const orderData = {
    dingdan: { id: 1, display: 'DD001', number: 'DD001', xiadan: '2024-01-15' },
    chanpin: { id: 1, display: 'CP001', bianhao: 'CP001' },
    zujian: { id: 1, display: '门板组件', name: '门板组件' },
    bancai: { id: 1 },
    shuliang: 10,
    date: new Date().toISOString(),
    user: { id: localStorage.getItem("userId") }
};

// 显示确认弹窗
modal.setModalName('purchase-confirm-modal', orderData)
    .then(result => {
        console.log('用户确认提交:', result);
    })
    .catch(error => {
        console.log('用户取消或出错:', error);
    });
```

## 配置说明

### 弹窗配置结构

```javascript
const purchaseConfirmModalConfig = {
    title: '确认提交采购信息',
    config: [
        // 表单字段配置
    ],
    beforeShow: async function(orderData) {
        // 数据预处理逻辑
    },
    onSubmit: async function(formData) {
        // 提交处理逻辑
    }
};
```

### 数据格式要求

传入的 `orderData` 应包含以下结构：

```javascript
{
    dingdan: {          // 订单信息（可选）
        id: number,
        display: string,
        number: string,
        xiadan: string
    },
    chanpin: {          // 产品信息（可选）
        id: number,
        display: string,
        bianhao: string
    },
    zujian: {           // 组件信息（可选）
        id: number,
        display: string,
        name: string
    },
    bancai: {           // 板材信息（必需）
        id: number
    },
    shuliang: number,   // 采购数量（必需）
    date: string,       // 提交日期
    user: {             // 用户信息
        id: string
    }
}
```

## 测试方法

### 1. 使用测试页面

打开 `test-purchase-confirm.html` 页面，点击不同的测试按钮：

- **测试基础采购订单**：包含订单和板材信息
- **测试完整采购订单**：包含完整的订单、产品、组件、板材信息
- **测试最小化订单**：仅包含必需的板材和数量信息

### 2. 在实际页面中测试

1. 打开 `main/tianjia.html` 页面
2. 选择订单、产品、组件、板材
3. 输入采购数量
4. 点击"提交订单"按钮
5. 查看确认弹窗是否正确显示
6. 测试确认提交和取消功能

## 自定义扩展

### 1. 修改显示字段

在 `purchase-confirm-modal.js` 的 `config` 数组中添加或修改字段：

```javascript
{
    field: 'newField',
    title: '新字段',
    type: 'text',
    readonly: true,
    placeholder: '新字段说明'
}
```

### 2. 修改数据处理逻辑

在 `beforeShow` 函数中添加自定义的数据处理：

```javascript
beforeShow: async function(orderData) {
    // 自定义数据处理
    const customData = await processCustomData(orderData);
    
    return {
        newField: { value: customData }
    };
}
```

### 3. 修改提交逻辑

在 `onSubmit` 函数中添加自定义的提交处理：

```javascript
onSubmit: async function(formData) {
    // 自定义提交前处理
    const processedData = await preProcessData(formData);
    
    // 调用API提交
    await customSubmitAPI(processedData);
    
    return true; // 成功返回true，失败返回false
}
```

## 注意事项

1. **依赖关系**：确保已加载 jQuery、Bootstrap、Select2、SweetAlert2 等依赖库
2. **数据管理器**：需要 `window.parent.dataManager` 可用
3. **用户信息**：需要在 localStorage 中设置 `userId` 和 `userName`
4. **样式兼容**：确保CSS样式与现有系统兼容
5. **错误处理**：建议添加完善的错误处理和用户提示

## 更新日志

- **v1.0.0** (2024-01-15)
  - 初始版本发布
  - 支持基本的采购信息确认功能
  - 集成到现有的弹窗系统中
  - 提供完整的测试页面和文档

## 技术支持

如有问题或建议，请联系开发团队或查看相关技术文档。