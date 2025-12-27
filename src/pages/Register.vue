<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { register, login, me } from '@/api/auth'
import { uploadQualificationProof } from '@/api/fileUpload'

const router = useRouter()
const loading = ref(false)
const userType = ref<'student' | 'teacher'>('student')
const fileList = ref<any[]>([])
const form = reactive({
  username: '',
  password: '',
  email: '',
  realName: '',
  phone: '',
  qualificationProof: '',
})

async function onFileChange(file: any) {
  const raw = file.raw
  if (!raw) return
  // Limit 5MB
  if (raw.size / 1024 / 1024 > 5) {
    ElMessage.error('文件大小不能超过 5MB')
    fileList.value = []
    return
  }
  try {
    const res = await uploadQualificationProof(raw)
    // assuming res is { url: '...' } or similar. If it's MapString, check keys.
    // Based on typical backend, it might be just the string or object.
    // Let's assume it returns { url: ... } or check usage.
    // Since types says MapString, let's take the first value or 'url' key.
    const url = res.url || Object.values(res)[0]
    form.qualificationProof = url
    ElMessage.success('上传成功')
  } catch (e: any) {
    ElMessage.error('上传失败')
    fileList.value = []
  }
}

async function onSubmit() {
  if (userType.value === 'teacher' && !form.qualificationProof) {
    ElMessage.warning('教师注册需上传资质证明')
    return
  }

  loading.value = true
  try {
    await register({
      username: form.username,
      password: form.password,
      email: form.email || undefined,
      realName: form.realName || undefined,
      phone: form.phone || undefined,
      userType: userType.value,
      qualificationProof: userType.value === 'teacher' ? form.qualificationProof : undefined,
    } as any)
    
    if (userType.value === 'teacher') {
      ElMessage.success('注册提交成功，请等待管理员审核')
      router.replace('/login')
    } else {
      await login({ username: form.username, password: form.password })
      const profile = await me()
      localStorage.setItem('userType', profile.userType || 'student')
      if (profile.userId != null) localStorage.setItem('userId', String(profile.userId))
      if (profile.username) localStorage.setItem('username', profile.username)
      if (profile.realName) localStorage.setItem('realName', profile.realName)
      ElMessage.success('注册成功')
      router.replace('/student/home')
    }
  } catch (e: any) {
    ElMessage.error(e?.message || '注册失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div style="height:100%;display:flex;align-items:center;justify-content:center;padding:24px">
    <el-card style="width: 420px;border-radius:12px">
      <div style="font-size:18px;font-weight:600;margin-bottom:16px;text-align:center">
        {{ userType === 'teacher' ? '教师注册' : '学生注册' }}
      </div>
      
      <el-tabs v-model="userType" stretch style="margin-bottom:16px">
        <el-tab-pane label="我是学生" name="student" />
        <el-tab-pane label="我是教师" name="teacher" />
      </el-tabs>

      <el-form label-width="88px">
        <el-form-item label="用户名">
          <el-input v-model="form.username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" placeholder="请输入密码" show-password />
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="form.realName" placeholder="真实姓名" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" placeholder="邮箱（可选）" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" placeholder="手机号（可选）" />
        </el-form-item>
        
        <el-form-item v-if="userType === 'teacher'" label="资质证明">
          <el-upload
            v-model:file-list="fileList"
            :limit="1"
            :auto-upload="false"
            :on-change="onFileChange"
            accept=".pdf,.jpg,.png,.jpeg,.doc,.docx"
          >
            <el-button type="primary" link>点击上传</el-button>
            <template #tip>
              <div style="font-size:12px;color:#909399;line-height:1.4">
                请上传学历证书或工作证明（支持PDF/图片/Word，5MB以内）
              </div>
            </template>
          </el-upload>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="loading" style="width:100%" @click="onSubmit">
            {{ userType === 'teacher' ? '提交审核' : '注册并登录' }}
          </el-button>
        </el-form-item>
        <el-form-item>
          <el-button text style="width:100%" @click="router.push('/login')">已有账号？去登录</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

