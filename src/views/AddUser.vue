<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useUsersStore } from '@/stores/users'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { 
  UserPlus, 
  User, 
  Mail, 
  Phone, 
  Lock, 
  ShieldCheck, 
  ChevronRight,
  CheckCircle2,
  AlertCircle
} from 'lucide-vue-next'

const authStore = useAuthStore()
const usersStore = useUsersStore()
const router = useRouter()
const isLoading = ref(false)
const message = ref({ type: '', text: '' })

const form = ref({
  full_name: '',
  email: '',
  phone_number: '',
  password: '',
  role: 'PILGRIM'
})

const handleAddUser = async () => {
  if (!authStore.isAdmin) return
  
  isLoading.value = true
  message.value = { type: '', text: '' }
  
  try {
    // Call the store action to create user
    await usersStore.createUser({
      full_name: form.value.full_name.trim(),
      email: form.value.email.trim(),
      phone: form.value.phone_number.trim(),
      phone_number: form.value.phone_number.trim(),
      password: form.value.password,
      password_confirmation: form.value.password,
      role: String(form.value.role).toUpperCase()
    })
    
    message.value = { 
      type: 'success', 
      text: `تمت إضافة ${form.value.full_name} بنجاح. جاري توجيهك...` 
    }
    
    // Automatic navigation after brief delay to show success message
    setTimeout(() => {
        router.push({ name: 'user-management' })
    }, 1500)
    
    // Clear form
    form.value = {
      full_name: '',
      email: '',
      phone_number: '',
      password: '',
      role: 'PILGRIM'
    }
  } catch (e) {
    console.error('AddUser error:', e.response?.data)
    const errorData = e.response?.data
    let errorMsg = 'عذراً، حدث خطأ أثناء إضافة المستخدم الجديد'

    if (errorData?.errors) {
      errorMsg = Object.values(errorData.errors).flat().join(', ')
    } else if (errorData?.message) {
      errorMsg = errorData.message
    } else if (typeof errorData === 'string') {
      errorMsg = errorData
    }

    message.value = { 
      type: 'error', 
      text: errorMsg
    }
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="p-6 sm:p-10 space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
    
    <!-- HEADER -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div class="space-y-1">
        <h1 class="text-3xl font-medium text-[#3E2723]">إضافة مستخدم جديد</h1>
        <p class="text-[#8D6E63] font-normal text-sm flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-[#D4AF37]"></span>
            صلاحيات الإدارة: توسيع فريق عمل نُسك
        </p>
      </div>
      
      <router-link to="/">
        <Button variant="outline" class="border-[#E6D2B5] text-[#3E2723] hover:bg-[#E6D2B5]/20 rounded-2xl h-12 px-6">
           <ChevronRight class="ml-2 h-4 w-4" />
           العودة للوحة التحكم
        </Button>
      </router-link>
    </div>

    <!-- MAIN FORM CONTAINER -->
    <div class="max-w-4xl mx-auto pt-4">
      <Card class="bg-white/40 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[3rem] shadow-2xl overflow-hidden transition-all duration-500">
        
        <CardHeader class="border-b border-[#E6D2B5]/20 px-10 py-8 bg-white/20">
          <div class="flex items-center gap-4">
             <div class="bg-[#D4AF37] p-3 rounded-2xl shadow-lg">
                <UserPlus class="h-6 w-6 text-white" />
             </div>
             <div>
                <CardTitle class="text-2xl font-medium text-[#3E2723]">بيانات الموظف</CardTitle>
                <CardDescription class="text-[#8D6E63] font-normal">يرجى تعبئة كافة الحقول لإنشاء الحساب رسمياً</CardDescription>
             </div>
          </div>
        </CardHeader>

        <CardContent class="p-10">
           <!-- FEEDBACK -->
           <div v-if="message.text" :class="[
              'p-5 rounded-3xl border mb-8 flex items-center text-sm font-black animate-in fade-in slide-in-from-top-4 transition-all',
              message.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
            ]">
              <CheckCircle2 v-if="message.type === 'success'" class="ml-3 h-6 w-6 text-green-600" />
              <AlertCircle v-else class="ml-3 h-6 w-6 text-red-600" />
              <span class="flex-1">{{ message.text }}</span>
           </div>

           <form @submit.prevent="handleAddUser" class="space-y-8">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <!-- Full Name -->
                 <div class="space-y-2">
                    <Label class="text-[#3E2723] font-medium mr-2 text-xs uppercase tracking-tighter">الاسم بالكامل</Label>
                    <div class="relative group">
                       <User class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                       <Input 
                        v-model="form.full_name" 
                        required 
                        placeholder="عبدالله محمد علي" 
                        class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white/50 focus:bg-white transition-all font-bold"
                       />
                    </div>
                 </div>

                 <!-- Email -->
                 <div class="space-y-2">
                    <Label class="text-[#3E2723] font-medium mr-2 text-xs uppercase tracking-tighter">البريد الإلكتروني</Label>
                    <div class="relative group">
                       <Mail class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                       <Input 
                        v-model="form.email" 
                        type="email" 
                        required 
                        placeholder="example@nusuk.sa" 
                        class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white/50 focus:bg-white transition-all font-bold"
                       />
                    </div>
                 </div>

                 <!-- Phone Number -->
                 <div class="space-y-2">
                    <Label class="text-[#3E2723] font-medium mr-2 text-xs uppercase tracking-tighter">رقم الجوال</Label>
                    <div class="relative group">
                       <Phone class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                       <Input 
                        v-model="form.phone_number" 
                        dir="ltr" 
                        placeholder="+966 5X XXX XXXX" 
                        class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white/50 focus:bg-white transition-all font-bold"
                       />
                    </div>
                 </div>

                 <!-- Role Selection -->
                 <div class="space-y-2">
                    <Label class="text-[#3E2723] font-medium mr-2 text-xs uppercase tracking-tighter">صلاحيات المستخدم</Label>
                    <div class="relative group">
                       <ShieldCheck class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] z-10 pointer-events-none" />
                       <Select v-model="form.role">
                          <SelectTrigger class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white/50 focus:bg-white transition-all font-black">
                            <SelectValue placeholder="اختر الدور الوظيفي" />
                          </SelectTrigger>
                          <SelectContent>
                             <SelectItem value="PILGRIM">معتمر (Pilgrim)</SelectItem>
                             <SelectItem value="SUPPORT">الدعم الفني (Support)</SelectItem>
                             <SelectItem value="SUPERVISOR">مشرف (Supervisor)</SelectItem>
                             <SelectItem value="ADMIN">مدير (Admin)</SelectItem>
                          </SelectContent>
                       </Select>
                    </div>
                 </div>
              </div>

              <!-- Password -->
              <div class="space-y-2">
                 <Label class="text-[#3E2723] font-medium mr-2 text-xs uppercase tracking-tighter">كلمة المرور المؤقتة</Label>
                 <div class="relative group">
                    <Lock class="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                    <Input 
                      v-model="form.password" 
                      type="password" 
                      required 
                      placeholder="********" 
                      class="h-14 pr-12 rounded-2xl border-[#E6D2B5]/60 bg-white/50 focus:bg-white transition-all font-bold shadow-inner"
                    />
                 </div>
                 <p class="text-[10px] text-[#8D6E63] font-normal mt-2 pr-2">سيُطلب من المستخدم تغيير كلمة المرور عند أول تسجيل دخول.</p>
              </div>

              <div class="pt-6">
                 <Button 
                    type="submit" 
                    :disabled="isLoading"
                    class="w-full h-16 rounded-[1.75rem] bg-[#3E2723] text-[#E6D2B5] font-medium text-xl shadow-2xl hover:shadow-[0_20px_40px_rgba(62,39,35,0.4)] transition-all active:scale-[0.98] flex items-center justify-center gap-3"
                 >
                    <UserPlus class="h-6 w-6" />
                    تأكيد وإضافة المستخدم
                 </Button>
              </div>
           </form>
        </CardContent>

        <CardFooter class="bg-white/10 px-10 py-6 border-t border-[#E6D2B5]/20 flex justify-between items-center text-[10px] font-black text-[#8D6E63] uppercase tracking-widest">
           <span>نظام نُسك لإدارة الموارد البشرية</span>
           <span class="text-[#D4AF37]">الإصدار الآمن v2.1</span>
        </CardFooter>
      </Card>
    </div>

  </div>
</template>

<style scoped>
@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slide-in-from-bottom {
  from { transform: translateY(30px); }
  to { transform: translateY(0); }
}

.animate-in {
  animation-duration: 0.8s;
  animation-fill-mode: both;
}

.fade-in { animation-name: fade-in; }
.slide-in-from-bottom-6 { animation-name: slide-in-from-bottom; }
</style>
