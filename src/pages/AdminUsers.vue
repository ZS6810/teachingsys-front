<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { createUser, deleteUser, getRoles, getUserRolesByUserId, getUsers, updateUser, createUserRole, deleteUserRole } from '@/api/admin'
import type { User, Role, UserRole } from '@/types'

const loading = ref(false)
const users = ref<User[]>([])
const roleMap = ref<Record<number, Role>>({})
const userRoleMap = ref<Record<number, UserRole[]>>({})

const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

const keyword = ref('')
const filterType = ref<'student' | 'teacher' | 'admin' | ''>('')
const filterStatus = ref<'active' | 'inactive' | 'pending' | ''>('')

const dialogVisible = ref(false)
const currentUser = ref<Partial<User>>({})
const isEdit = ref(false)

const roles = ref<Role[]>([])

async function loadRoles() {
  const res = await getRoles()
  roles.value = res.content || []
  roleMap.value = Object.fromEntries((roles.value || []).map((r) => [r.id!, r]))
}

async function loadUsers() {
  loading.value = true
  try {
    const res = await getUsers(currentPage.value - 1, pageSize.value)
    users.value = res.content || []
    // 优先使用 totalElements (总记录数)，如果后端未返回则回退到 numberOfElements (当前页记录数)
    total.value = res.totalElements ?? res.numberOfElements ?? 0
    for (const u of users.value) {
      if (!u.id) continue
      userRoleMap.value[u.id] = await getUserRolesByUserId(u.id)
    }
  } catch (e: any) {
    ElMessage.error(e?.message || '加载用户失败')
  } finally {
    loading.value = false
  }
}

function handleSizeChange(val: number) {
  pageSize.value = val
  currentPage.value = 1
  loadUsers()
}

function handleCurrentChange(val: number) {
  currentPage.value = val
  loadUsers()
}

function openCreate() {
  isEdit.value = false
  currentUser.value = { userType: 'student', status: 'active' }
  dialogVisible.value = true
}

function openEdit(u: User) {
  isEdit.value = true
  currentUser.value = { ...u }
  dialogVisible.value = true
}

async function saveUser() {
  try {
    if (isEdit.value && currentUser.value.id) {
      await updateUser(currentUser.value.id, currentUser.value)
      ElMessage.success('更新成功')
    } else {
      await createUser(currentUser.value as User)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    await loadUsers()
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  }
}

async function removeUser(u: User) {
  await ElMessageBox.confirm('确认删除该用户？', '提示', { type: 'warning' })
  try {
    if (u.id) await deleteUser(u.id)
    ElMessage.success('删除成功')
    await loadUsers()
  } catch (e: any) {
    ElMessage.error(e?.message || '删除失败')
  }
}

async function addRoleToUser(u: User, roleId: number) {
  if (!u.id || !roleId) return
  const body: UserRole = { user: { id: u.id }, role: { id: roleId } } as any
  try {
    await createUserRole(body)
    ElMessage.success('已分配角色')
    userRoleMap.value[u.id] = await getUserRolesByUserId(u.id)
  } catch (e: any) {
    ElMessage.error(e?.message || '分配失败')
  }
}

async function removeUserRole(ur: UserRole) {
  if (!ur.id) return
  try {
    await deleteUserRole(ur.id)
    ElMessage.success('已移除角色')
    if (ur.user?.id) userRoleMap.value[ur.user.id] = await getUserRolesByUserId(ur.user.id)
  } catch (e: any) {
    ElMessage.error(e?.message || '移除失败')
  }
}

onMounted(async () => {
  await loadRoles()
  await loadUsers()
})
</script>

<template>
  <el-card style="border-radius:12px" :loading="loading">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
      <div style="font-size:16px;font-weight:700;color:#0f172a">用户管理</div>
      <div style="display:flex;gap:8px">
        <el-input v-model="keyword" placeholder="搜索用户名/姓名/邮箱" clearable style="width:240px" />
        <el-select v-model="filterType" placeholder="用户类型" clearable style="width:160px">
          <el-option label="学生" value="student" />
          <el-option label="教师" value="teacher" />
          <el-option label="管理员" value="admin" />
        </el-select>
        <el-select v-model="filterStatus" placeholder="状态" clearable style="width:160px">
          <el-option label="正常" value="active" />
          <el-option label="禁用" value="inactive" />
          <el-option label="待审核" value="pending" />
        </el-select>
        <el-button type="primary" @click="openCreate">新增用户</el-button>
        <el-button @click="loadUsers">刷新</el-button>
      </div>
    </div>

    <el-table :data="users" style="width:100%" empty-text="暂无数据">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="用户名" min-width="160" />
      <el-table-column prop="realName" label="姓名" min-width="140" />
      <el-table-column prop="email" label="邮箱" min-width="200" />
      <el-table-column prop="userType" label="类型" width="120" />
      <el-table-column prop="status" label="状态" width="120" />
      <el-table-column label="角色" min-width="220">
        <template #default="{ row }">
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            <el-tag v-for="ur in userRoleMap[row.id || 0] || []" :key="ur.id" closable @close="removeUserRole(ur)">
              {{ ur.role?.roleName || ur.role?.roleCode || '-' }}
            </el-tag>
            <el-select
              v-if="roles.length"
              placeholder="添加角色"
              style="width:160px"
              @change="(rid: number) => addRoleToUser(row, rid)"
            >
              <el-option v-for="r in roles" :key="r.id" :label="r.roleName || r.roleCode" :value="r.id!" />
            </el-select>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="220" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="openEdit(row)">编辑</el-button>
          <el-button type="danger" link @click="removeUser(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div style="margin-top: 20px; display: flex; justify-content: flex-end;">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
  </el-card>

  <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑用户' : '新增用户'" width="560px" destroy-on-close>
    <el-form :model="currentUser" label-width="90px">
      <el-form-item label="用户名">
        <el-input v-model="currentUser.username" />
      </el-form-item>
      <el-form-item label="姓名">
        <el-input v-model="currentUser.realName" />
      </el-form-item>
      <el-form-item label="邮箱">
        <el-input v-model="currentUser.email" />
      </el-form-item>
      <el-form-item label="电话">
        <el-input v-model="currentUser.phone" />
      </el-form-item>
      <el-form-item label="类型">
        <el-select v-model="currentUser.userType" style="width:200px">
          <el-option label="学生" value="student" />
          <el-option label="教师" value="teacher" />
          <el-option label="管理员" value="admin" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="currentUser.status" style="width:200px">
          <el-option label="正常" value="active" />
          <el-option label="禁用" value="inactive" />
          <el-option label="待审核" value="pending" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="saveUser">保存</el-button>
        <el-button @click="dialogVisible = false">取消</el-button>
      </el-form-item>
    </el-form>
  </el-dialog>
</template>
