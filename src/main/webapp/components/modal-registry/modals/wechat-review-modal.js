/**
 * 微信申请审核弹窗配置
 */
export const wechatReviewModalConfig = {
  title: '审核微信申请',
  config: [
    {
      field: 'nickname',
      title: '用户昵称',
      type: 'text',
      disabled: true,
      placeholder: '用户微信昵称'
    },
    {
      field: 'avatar_url',
      title: '头像',
      type: 'text',
      disabled: true,
      placeholder: '用户头像URL'
    },
    {
      field: 'phone_number',
      title: '电话号码',
      type: 'text',
      disabled: true,
      placeholder: '用户手机号'
    },
    {
      field: 'create_time',
      title: '申请时间',
      type: 'text',
      disabled: true,
      placeholder: '申请提交时间'
    },
    {
      field: 'status',
      title: '审核状态',
      type: 'select2',
      required: true,
      options: [
        { value: '1', label: '审核通过' },
        { value: '2', label: '审核拒绝' }
      ]
    },
    {
      field: 'remark',
      title: '审核备注',
      type: 'text',
      placeholder: '可选：添加审核备注'
    }
  ],
  
  // 弹窗显示前加载用户数据
  beforeShow: async (wechatUserId) => {
    try {
      const dataManager = window.parent?.dataManager || window.dataManager;
      if (!dataManager) {
        throw new Error('数据管理器未初始化');
      }
      
      // 获取微信用户信息
      const wechatUsers = dataManager.getWechatUsers() || [];
      const wechatUser = wechatUsers.find(user => user.id === wechatUserId);
      
      if (!wechatUser) {
        throw new Error('找不到微信用户信息');
      }
      
      // 设置表单字段的值
      return {
        nickname: { value: wechatUser.nickname || '' },
        avatar_url: { value: wechatUser.avatar_url || '' },
        phone_number: { value: wechatUser.phone_number || '' },
        create_time: { value: wechatUser.create_time || '' },
        status: { value: wechatUser.status || '' },
        wechatUserId: wechatUserId // 保存用户ID，用于提交时使用
      };
    } catch (error) {
      console.error('加载微信用户信息失败:', error);
      alert(`加载失败: ${error.message}`);
      return {};
    }
  },
  
  // 提交审核结果
  onSubmit: async (formData) => {
    try {
      const dataManager = window.parent?.dataManager || window.dataManager;
      if (!dataManager) {
        throw new Error('数据管理器未初始化');
      }
      
      // 处理审核数据
      const reviewData = {
        id: formData.wechatUserId,
        status: parseInt(formData.status),
        remark: formData.remark || '',
        last_updated: new Date().toISOString()
      };
      
      // 提交审核结果
      await dataManager.updateWechatUser(reviewData);
      alert('审核结果已更新！');
      
      // 刷新用户列表
      if (window.parent && window.parent.refreshWechatUserList) {
        window.parent.refreshWechatUserList();
      }
    } catch (error) {
      console.error('审核提交失败:', error);
      alert(`审核失败: ${error.message}`);
    }
  }
};