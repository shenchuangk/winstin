/**
 * 用户管理弹窗配置
 */

// 角色选项
const roleOptions = [
  { value: '0', label: '普通用户' },
  { value: '1', label: '生产专员' },
  { value: '2', label: '库存专员' },
  { value: '3', label: '管理员' }
];

// 添加用户弹窗配置
export const addUserModalConfig = {
  title: '添加系统用户',
  config: [
    {
      field: 'name',
      title: '姓名',
      type: 'text',
      required: true,
      placeholder: '请输入用户姓名'
    },
    {
      field: 'andy',
      title: '账号',
      type: 'text',
      required: true,
      placeholder: '请输入登录账号'
    },
    {
      field: 'password',
      title: '密码',
      type: 'text',
      required: true,
      placeholder: '请输入登录密码'
    },
    {
      field: 'role',
      title: '角色',
      type: 'select',
      required: true,
      options: roleOptions,
      value: '0'
    }
  ],
  
  // 提交表单
  onSubmit: async (formData) => {
    try {
      const dataManager = window.parent?.dataManager || window.dataManager;
      if (!dataManager) {
        throw new Error('数据管理器未初始化');
      }
      
      // 处理用户数据
      const userData = {
        name: formData.name,
        andy: formData.andy,
        password: formData.password,
        role: parseInt(formData.role),
        status: 'active',
        create_time: new Date().toISOString()
      };
      
      // 添加用户
      await dataManager.addEntity('user', userData);
      alert('用户添加成功！');
      
      // 返回成功结果
      return userData;
    } catch (error) {
      console.error('添加用户失败:', error);
      alert(`添加失败: ${error.message}`);
      return false;
    }
  }
};

// 编辑用户弹窗配置
export const editUserModalConfig = {
  title: '编辑系统用户',
  config: [
    {
      field: 'id',
      title: '用户ID',
      type: 'text',
      disabled: true,
      placeholder: '用户ID'
    },
    {
      field: 'name',
      title: '姓名',
      type: 'text',
      required: true,
      placeholder: '请输入用户姓名'
    },
    {
      field: 'andy',
      title: '账号',
      type: 'text',
      required: true,
      disabled: true,
      placeholder: '请输入登录账号'
    },
    {
      field: 'password',
      title: '密码',
      type: 'text',
      placeholder: '不修改请留空'
    },
    {
      field: 'role',
      title: '角色',
      type: 'select',
      required: true,
      options: roleOptions
    },
    {
      field: 'status',
      title: '状态',
      type: 'select',
      required: true,
      options: [
        { value: 'active', label: '启用' },
        { value: 'inactive', label: '禁用' }
      ]
    }
  ],
  
  // 弹窗显示前加载用户数据
  beforeShow: async (userData) => {
    try {
      // 初始化表单数据
      return {
        id: { value: userData.id || '' },
        name: { value: userData.name || '' },
        andy: { value: userData.andy || '' },
        role: { value: userData.role ? userData.role.toString() : '0' },
        status: { value: userData.status || 'active' }
      };
    } catch (error) {
      console.error('加载用户信息失败:', error);
      alert(`加载失败: ${error.message}`);
      return {};
    }
  },
  
  // 提交表单
  onSubmit: async (formData) => {
    try {
      const dataManager = window.parent?.dataManager || window.dataManager;
      if (!dataManager) {
        throw new Error('数据管理器未初始化');
      }
      
      // 处理用户数据
      const userData = {
        id: parseInt(formData.id),
        name: formData.name,
        andy: formData.andy,
        role: parseInt(formData.role),
        status: formData.status
      };
      
      // 如果有填写密码，则更新密码
      if (formData.password) {
        userData.password = formData.password;
      }
      
      // 更新用户
      await dataManager.updateEntity('user', userData);
      alert('用户信息更新成功！');
      
      // 返回成功结果
      return userData;
    } catch (error) {
      console.error('更新用户失败:', error);
      alert(`更新失败: ${error.message}`);
      return false;
    }
  }
};