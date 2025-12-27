<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { createRole, deleteRole, getRoles, updateRole } from '@/api/admin'
import type { Role } from '@/types'

const loading = ref(false)
const roles = ref<Role[]>([])
const dialog = ref(false)
const current = ref<Partial<Role>>({})
const isEdit = ref(false)

async function load() {
  loading.value = true
  try {
    const res = await getRoles()
    roles.value = res.content || []
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

function openCreate() {
  isEdit.value = false
  current.value = {}
  dialog.value = true
}
function openEdit(r: Role) {
  isEdit.value = true
  current.value = { ...r }
  dialog.value = true
}

async function save() {
  try {
    if (isEdit.value && current.value.id) {
      await updateRole(current.value.id, current.value)
      ElMessage.success('更新成功')
    } else {
      await createRole(current.value as Role)
      ElMessage.success('创建成功')
    }
    dialog.value = false
    await load()
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  }
}

async function remove(r: Role) {
  await ElMessageBox.confirm('确认删除该角色？', '提示', { type: 'warning' })
  try {
    if (r.id) await deleteRole(r.id)
    ElMessage.success('删除成功')
    await load()
  } catch (e: any) {
    ElMessage.error(e?.message || '删除失败')
  }
}

onMounted(load)
</script>

<template>
  <el-card style="border-radius:12px" :loading="loading">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
      <div style="font-size:16px;font-weight:700;color:#0f172a">系统设置（角色管理）</div>
      <div style="display:flex;gap:8px">
        <el-button type="primary" @click="openCreate">新增角色</el-button>
        <el-button @click="load">刷新</el-button>
      </div>
    </div>

    <el-table :data="roles" style="width:100%" empty-text="暂无数据">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="roleName" label="角色名" min-width="160" />
      <el-table-column prop="roleCode" label="编码" min-width="140" />
      <el-table-column prop="description" label="描述" min-width="220" show-overflow-tooltip />
      <el-table-column prop="permissions" label="权限" min-width="220" show-overflow-tooltip />
      <el-table-column label="操作" width="180" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="openEdit(row)">编辑</el-button>
          <el-button type="danger" link @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-card>

  <el-dialog v-model="dialog" :title="isEdit ? '编辑角色' : '新增角色'" width="560px" destroy-on-close>
    <el-form :model="current" label-width="90px">
      <el-form-item label="角色名">
        <el-input v-model="current.roleName" />
      </el-form-item>
      <el-form-item label="编码">
        <el-input v-model="current.roleCode" />
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="current.description" type="textarea" />
      </el-form-item>
      <el-form-item label="权限">
        <el-input v-model="current.permissions" type="textarea" placeholder="逗号分隔或JSON字符串" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="save">保存</el-button>
        <el-button @click="dialog = false">取消</el-button>
      </el-form-item>
    </el-form>
  </el-dialog>
</template>

