<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { useUsersStore } from '@/stores/users'

const authStore = useAuthStore()
const usersStore = useUsersStore()
const { users } = storeToRefs(usersStore)

onMounted(async () => {
    console.log('Component Mounted: Fetching users...');
    try {
        await usersStore.fetchUsers();
        console.log('Users in Component after fetch:', users.value);
    } catch (err) {
        console.error('Mount Fetch Error:', err);
    }
});

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { 
  Users, 
  Search, 
  MoreVertical, 
  Edit2, 
  UserX, 
  UserCheck, 
  Filter,
  UserPlus,
  Bell,
  Send
} from 'lucide-vue-next'
import { getImageUrl } from '@/lib/utils'
import { notificationService } from '@/services/notificationService'

const searchQuery = ref('')
const currentPage = ref(1)
const itemsPerPage = ref(10)

const filteredUsers = computed(() => {
  const allUsers = users.value || [];
  const query = (searchQuery.value || '').toLowerCase().trim();
  
  const result = allUsers.filter(user => {
    // Ensuring we handle null/undefined values from DB to prevent crashes
    const name = String(user.full_name || user.name || '').toLowerCase();
    const email = String(user.email || '').toLowerCase();
    const phone = String(user.phone_number || '').toLowerCase();
    
    return name.includes(query) || email.includes(query) || phone.includes(query);
  });
  
  // Reset page when filtering
  currentPage.value = 1
  return result
});

const totalPages = computed(() => Math.ceil(filteredUsers.value.length / itemsPerPage.value))

const paginatedUsers = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value
  const end = start + itemsPerPage.value
  return filteredUsers.value.slice(start, end)
})

const nextPage = () => {
  if (currentPage.value < totalPages.value) currentPage.value++
}

const prevPage = () => {
  if (currentPage.value > 1) currentPage.value--
}

const isEditing = ref(false)
const currentUser = ref(null)

const editUser = (user) => {
  currentUser.value = { ...user }
  isEditing.value = true
}

const handleStatusUpdate = async (userId, newStatus) => {
  try {
    await usersStore.updateStatus(userId, newStatus)
    // Silent update: store automatically re-fetches
  } catch (err) {
    console.error('Failed to update status', err)
  }
}

const saveUser = async () => {
  const userId = currentUser.value.user_id || currentUser.value.id
  if (!userId) {
    console.error('User ID is missing', currentUser.value)
    return
  }
  try {
    const payload = {
      ...currentUser.value,
      role: String(currentUser.value.role).toUpperCase()
    }
    await usersStore.updateUser(userId, payload)
    isEditing.value = false
  } catch (err) {
    console.error('Update User error:', err)
  }
}

// --- Notification Logic ---
const isNotifyOpen = ref(false)
const notifyTargetUser = ref(null)
const notifyForm = ref({
    title: '',
    message: ''
})
const isSendingNotification = ref(false)

const openNotifyDialog = (user) => {
    notifyTargetUser.value = user
    notifyForm.value = { title: '', message: '' }
    isNotifyOpen.value = true
}

const handleSendNotification = async () => {
    if (!notifyForm.value.title || !notifyForm.value.message) {
        alert('يرجى كتابة عنوان ورسالة الإشعار')
        return
    }
    
    // Fallback for ID depending on backend response struct
    const userId = notifyTargetUser.value.user_id || notifyTargetUser.value.id
    
    try {
        isSendingNotification.value = true
        await notificationService.sendUserNotification(userId, {
            title: notifyForm.value.title,
            message: notifyForm.value.message
        })
        alert('تم إرسال الإشعار للمستخدم بنجاح')
        isNotifyOpen.value = false
    } catch (error) {
        console.error('Failed to send notification:', error)
        alert('فشل إرسال الإشعار، تأكد من أن المستخدم لديه توكن مسجل')
    } finally {
        isSendingNotification.value = false
    }
}

</script>

<template>
  <div class="p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
    
    <!-- HEADER -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <h1 class="text-4xl font-black text-[#3E2723] tracking-tight">إدارة المستخدمين</h1>
        <p class="text-[#8D6E63] font-bold text-sm mt-2 flex items-center gap-2">
            <Users class="h-4 w-4 text-[#D4AF37]" />
            عرض وتحديث كافة حسابات الموظفين وإدارة الصلاحيات
        </p>
      </div>

      <router-link v-if="authStore.isAdmin" to="/app/users/add">
        <Button class="bg-[#D4AF37] hover:bg-[#B59124] text-white rounded-2xl h-14 px-8 shadow-xl font-black text-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
            <UserPlus class="h-6 w-6" />
            إضافة مستخدم جديد
        </Button>
      </router-link>
    </div>

    <!-- MAIN CARD -->
    <Card class="bg-white/40 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[3rem] shadow-2xl overflow-hidden">
      <CardHeader class="px-10 py-8 border-b border-[#E6D2B5]/20 bg-white/20">
    <!-- SEARCH & FILTERS -->
    <div class="flex flex-col md:flex-row gap-6">
        <div class="relative flex-1 group">
            <Search class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
            <Input 
                v-model="searchQuery"
                placeholder="بحث باسم المستخدم، البريد، أو رقم الجوال..." 
                class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-md font-bold shadow-sm"
            />
        </div>
        
        <div class="flex gap-4">
             <Badge variant="outline" class="h-14 px-6 rounded-2xl border-[#E6D2B5] text-[#3E2723] font-black bg-white/40">
                إجمالي المسجلين: {{ users.length }}
            </Badge>
        </div>
    </div>
      </CardHeader>

    <!-- USERS TABLE -->
    <CardContent class="p-0">
        <div class="overflow-x-auto">
            <Table>
                <TableHeader class="bg-[#3E2723]/5">
                    <TableRow class="hover:bg-transparent border-[#E6D2B5]/20">
                        <TableHead class="text-right py-6 font-black text-[#3E2723] pr-10">المستخدم</TableHead>
                        <TableHead class="text-right font-black text-[#3E2723]">صلاحية الوصول</TableHead>
                        <TableHead class="text-right font-black text-[#3E2723]">تواصل</TableHead>
                        <TableHead class="text-right font-black text-[#3E2723]">الحالة</TableHead>
                        <TableHead class="text-center font-black text-[#3E2723] pl-10">خيارات</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow v-for="user in paginatedUsers" :key="user.user_id" class="border-[#E6D2B5]/10 hover:bg-[#E6D2B5]/5 transition-colors">
                        <TableCell class="py-6 pr-10">
                            <div class="flex items-center gap-4">
                                <div class="h-12 w-12 rounded-2xl overflow-hidden bg-gradient-to-br from-[#E6D2B5] to-[#C3A988] flex items-center justify-center text-[#3E2723] font-black text-xl shadow-sm border border-[#E6D2B5]/30">
                                    <img v-if="user.avatar" :src="getImageUrl(user.avatar)" class="h-full w-full object-cover" />
                                    <span v-else>{{ (user.full_name || 'U').charAt(0) }}</span>
                                </div>
                                <div class="flex flex-col">
                                    <span class="font-black text-[#3E2723] text-lg">{{ user.full_name }}</span>
                                    <span class="text-xs text-[#8D6E63] font-bold">{{ user.email }}</span>
                                </div>
                            </div>
                        </TableCell>
                        <TableCell>
                            <Badge variant="secondary" class="bg-[#3E2723]/10 text-[#3E2723]">
                                {{ user.role === 'ADMIN' ? 'مدير' : (user.role === 'SUPERVISOR' ? 'مشرف' : (user.role === 'SUPPORT' ? 'الدعم الفني' : 'معتمر')) }}
                            </Badge>
                        </TableCell>
                        <TableCell>
                            <span class="text-sm font-bold text-[#3E2723]" dir="ltr">{{ user.phone_number }}</span>
                        </TableCell>
                        <TableCell>
                            <Badge 
                                :variant="user.account_status === 'ACTIVE' ? 'success' : (user.account_status === 'BLOCKED' ? 'destructive' : 'outline')" 
                                class="min-w-[70px] justify-center h-8 rounded-lg shadow-sm font-black transition-all"
                            >
                                {{ user.account_status === 'ACTIVE' ? 'نشط' : (user.account_status === 'BLOCKED' ? 'محظور' : 'معطل') }}
                            </Badge>
                        </TableCell>
                        <TableCell class="text-center pl-10">
                            <DropdownMenu v-if="authStore.isAdmin || authStore.isSupervisor">
                                <DropdownMenuTrigger as-child>
                                    <Button variant="ghost" size="icon" class="h-10 w-10 p-0 rounded-xl hover:bg-[#E6D2B5]/30 group/btn transition-all">
                                        <MoreVertical class="h-5 w-5 text-[#3E2723] group-hover/btn:scale-110 transition-transform" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" class="w-56 p-2 rounded-2xl border-[#E6D2B5]/40 bg-white/95 backdrop-blur-xl shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                                    <DropdownMenuItem @click="editUser(user)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-[#3E2723]/5 transition-colors group/item relative overflow-hidden">
                                        <div class="h-8 w-8 rounded-lg bg-[#D4AF37]/10 flex items-center justify-center group-hover/item:bg-[#D4AF37]/20 transition-colors">
                                            <Edit2 class="h-4 w-4 text-[#D4AF37]" />
                                        </div>
                                        <div class="flex flex-col">
                                            <span class="text-sm font-black text-[#3E2723]">تعديل الملف</span>
                                            <span class="text-[10px] text-[#8D6E63] font-bold">تحديث البيانات الشخصية</span>
                                        </div>
                                    </DropdownMenuItem>
                                    
                                    <DropdownMenuItem @click="openNotifyDialog(user)" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-[#3E2723]/5 transition-colors group/item relative overflow-hidden">
                                        <div class="h-8 w-8 rounded-lg bg-[#D4AF37]/10 flex items-center justify-center group-hover/item:bg-[#D4AF37]/20 transition-colors">
                                            <Bell class="h-4 w-4 text-[#D4AF37]" />
                                        </div>
                                        <div class="flex flex-col">
                                            <span class="text-sm font-black text-[#3E2723]">إرسال إشعار</span>
                                            <span class="text-[10px] text-[#8D6E63] font-bold">رسالة فردية للمستخدم</span>
                                        </div>
                                    </DropdownMenuItem>
                                    
                                    <template v-if="authStore.isAdmin">
                                        <DropdownMenuSeparator class="my-2 bg-[#E6D2B5]/20" />
                                        
                                        <DropdownMenuItem @click="handleStatusUpdate(user.user_id, user.account_status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')" class="gap-3 py-3 px-4 rounded-xl cursor-pointer hover:bg-[#3E2723]/5 transition-colors group/status overflow-hidden">
                                            <div :class="[
                                                'h-8 w-8 rounded-lg flex items-center justify-center transition-colors',
                                                user.account_status === 'ACTIVE' ? 'bg-red-50 group-hover/status:bg-red-100' : 'bg-green-50 group-hover/status:bg-green-100'
                                            ]">
                                                <component 
                                                    :is="user.account_status === 'ACTIVE' ? UserX : UserCheck" 
                                                    class="h-4 w-4" 
                                                    :class="user.account_status === 'ACTIVE' ? 'text-red-500' : 'text-green-600'" 
                                                />
                                            </div>
                                            <div class="flex flex-col">
                                                <span class="text-sm font-black transition-colors" :class="user.account_status === 'ACTIVE' ? 'text-red-600' : 'text-green-700'">
                                                    {{ user.account_status === 'ACTIVE' ? 'تعطيل الحساب' : 'تنشيط الحساب' }}
                                                </span>
                                                <span class="text-[10px] text-[#8D6E63] font-bold">تغيير حالة وصول المستخدم</span>
                                            </div>
                                        </DropdownMenuItem>
                                    </template>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <div v-else class="text-[#C3A988] text-xs font-bold italic">—</div>
                        </TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </div>

        <!-- PAGINATION CONTROLS -->
        <div class="flex items-center justify-between px-10 py-6 border-t border-[#E6D2B5]/20 bg-[#3E2723]/5">
            <div class="flex items-center gap-4">
                <span class="text-sm font-bold text-[#8D6E63]">
                    عرض {{ Math.min(itemsPerPage, filteredUsers.length) }} من أصل {{ filteredUsers.length }} مستخدم
                </span>
            </div>
            <div class="flex items-center gap-2">
                <Button 
                    variant="outline" 
                    class="h-10 px-4 rounded-xl border-[#E6D2B5]/60 font-bold"
                    :disabled="currentPage === 1"
                    @click="prevPage"
                >
                    السابق
                </Button>
                <div class="flex items-center gap-1 mx-2">
                    <span class="h-8 w-8 flex items-center justify-center rounded-lg bg-[#D4AF37] text-white font-black shadow-lg">
                        {{ currentPage }}
                    </span>
                    <span class="text-[#8D6E63] font-bold mx-1">من</span>
                    <span class="text-[#3E2723] font-black">{{ totalPages || 1 }}</span>
                </div>
                <Button 
                    variant="outline" 
                    class="h-10 px-4 rounded-xl border-[#E6D2B5]/60 font-bold"
                    :disabled="currentPage >= totalPages"
                    @click="nextPage"
                >
                    التالي
                </Button>
            </div>
        </div>
      </CardContent>
    </Card>

    <!-- EDIT DIALOG -->
    <Dialog v-model:open="isEditing">
        <DialogContent class="max-w-2xl bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-10">
            <DialogHeader>
                <DialogTitle class="text-3xl font-medium text-[#3E2723]">تحديث مستخدم</DialogTitle>
                <DialogDescription class="font-normal text-[#8D6E63] mt-2">تعديل بيانات المستخدم {{ currentUser?.full_name }}</DialogDescription>
            </DialogHeader>

            <div v-if="currentUser" class="grid grid-cols-1 md:grid-cols-2 gap-8 my-8">
                <div class="space-y-3">
                    <Label class="font-medium text-[#3E2723] text-xs uppercase pr-2">الاسم بالكامل</Label>
                    <Input v-model="currentUser.full_name" class="h-14 rounded-2xl border-[#E6D2B5]/60" />
                </div>
                <div class="space-y-3">
                    <Label class="font-medium text-[#3E2723] text-xs uppercase pr-2">البريد الإلكتروني</Label>
                    <Input v-model="currentUser.email" class="h-14 rounded-2xl border-[#E6D2B5]/60" />
                </div>
                <div class="space-y-3">
                    <Label class="font-medium text-[#3E2723] text-xs uppercase pr-2">رقم الجوال</Label>
                    <Input v-model="currentUser.phone_number" dir="ltr" class="h-14 rounded-2xl border-[#E6D2B5]/60" />
                </div>
                <div class="space-y-3">
                    <Label class="font-medium text-[#3E2723] text-xs uppercase pr-2">الدور</Label>
                    <select v-model="currentUser.role" class="flex h-14 w-full items-center justify-between rounded-2xl border border-[#E6D2B5]/60 bg-white/50 px-4 py-2 text-sm font-medium text-[#3E2723]">
                        <option value="ADMIN">مدير</option>
                        <option value="SUPERVISOR">مشرف</option>
                        <option value="SUPPORT">الدعم الفني</option>
                        <option value="PILGRIM">معتمر</option>
                    </select>
                </div>
            </div>

            <DialogFooter class="mt-4 gap-4 sm:justify-center">
                <Button variant="outline" @click="isEditing = false" class="min-w-[120px] rounded-2xl h-12 font-medium border-[#E6D2B5]/60 transition-all">
                    إلغاء التراجع
                </Button>
                <Button @click="saveUser" class="min-w-[150px] rounded-2xl h-12 font-medium bg-[#3E2723] hover:bg-black text-[#E6D2B5] shadow-lg transition-all active:scale-[0.98]">
                    حفظ التغييرات
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    <!-- NOTIFICATION DIALOG -->
    <Dialog v-model:open="isNotifyOpen">
        <DialogContent class="max-w-lg bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-8">
            <DialogHeader>
                <div class="flex items-center gap-3 mb-2">
                    <div class="h-10 w-10 rounded-full bg-[#D4AF37]/10 flex items-center justify-center">
                        <Bell class="h-5 w-5 text-[#D4AF37]" />
                    </div>
                    <div>
                        <DialogTitle class="text-2xl font-black text-[#3E2723]">إرسال إشعار فوري</DialogTitle>
                        <DialogDescription class="font-bold text-[#8D6E63]">
                            إلى: {{ notifyTargetUser?.full_name }}
                        </DialogDescription>
                    </div>
                </div>
            </DialogHeader>

            <div class="space-y-4 my-6">
                <div class="space-y-2">
                    <Label class="font-black text-[#3E2723] text-xs">عنوان الإشعار</Label>
                    <Input v-model="notifyForm.title" placeholder="تنبيه هام..." class="h-12 rounded-xl border-[#E6D2B5]/60 font-bold" />
                </div>
                <div class="space-y-2">
                    <Label class="font-black text-[#3E2723] text-xs">نص الرسالة</Label>
                    <Input v-model="notifyForm.message" placeholder="محتوى الرسالة..." class="h-12 rounded-xl border-[#E6D2B5]/60 font-bold" />
                </div>
            </div>

            <DialogFooter class="gap-3 sm:justify-center">
                <Button variant="outline" @click="isNotifyOpen = false" class="flex-1 rounded-xl h-12 font-black border-[#E6D2B5]/60">إلغاء</Button>
                <Button 
                    @click="handleSendNotification" 
                    :disabled="isSendingNotification"
                    class="flex-[2] rounded-xl h-12 font-black bg-[#3E2723] hover:bg-black text-[#E6D2B5] shadow-lg flex items-center justify-center gap-2"
                >
                    <Send v-if="!isSendingNotification" class="h-4 w-4" />
                    <span v-else class="animate-spin h-4 w-4 border-2 border-white/20 border-t-white rounded-full"></span>
                    {{ isSendingNotification ? 'جاري الإرسال...' : 'إرسال الآن' }}
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

  </div>
</template>

<style scoped>
@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes slide-in-from-bottom { from { transform: translateY(30px); } to { transform: translateY(0); } }

.animate-in {
  animation-duration: 0.8s;
  animation-fill-mode: both;
}

.fade-in { animation-name: fade-in; }
.slide-in-from-bottom-6 { animation-name: slide-in-from-bottom; }
</style>
