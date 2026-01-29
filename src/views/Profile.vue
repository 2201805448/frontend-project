<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { 
  User, 
  Mail, 
  Phone, 
  ShieldCheck, 
  Edit3, 
  CheckCircle2, 
  Camera,
  Info,
  Lock,
  ShieldAlert,
  Loader2
} from 'lucide-vue-next'
import { getImageUrl } from '@/lib/utils'

const authStore = useAuthStore()
const router = useRouter() // Ensure router is available for navigation checks if needed
const route = useRoute()
const targetUserProfile = ref(null)
const isEditing = ref(false)
const isLoading = ref(false)
const message = ref({ type: '', text: '' })

// --- HELPER: Map User Object to Form Data (Pure Function) ---
const getFormData = (user) => {
    const u = user || {}
    
    // CRITICAL: Ensure gender is ALWAYS uppercase logic
    let userGender = u.gender || 'MALE'
    if (userGender) {
        userGender = String(userGender).toUpperCase()
    }
    const validGender = (userGender === 'MALE' || userGender === 'FEMALE') ? userGender : 'MALE'

    return {
        full_name: u.full_name || u.name || '',
        email: u.email || '',
        phone_number: u.phone_number || '',
        gender: validGender,
        nationality: u.nationality || '',
        passport_name: u.passport_name || u.full_name || u.name || '',
        passport_number: u.passport_number || u.passport || '',
        date_of_birth: u.date_of_birth || '',
        emergency_call: u.emergency_call || '',
        notes: u.notes || '',
        passport_img: null, // Files always start null
        visa_img: null,
        current_password: '',
        new_password: '',
        new_password_confirmation: ''
    }
}

// --- STATE INITIALIZATION ---
// Initialize directly from store if available to avoid empty flash
const editForm = ref(getFormData(authStore.user))

// --- ACTION HELPER: Sync Logic ---
const syncForm = (u = null) => {
    // If we are admin editing someone else, prioritize that user
    // Otherwise use authStore.user
    const sourceUser = u || targetUserProfile.value || authStore.user || {}
    
    console.log('🔄 syncForm executing with user:', sourceUser)
    
    // Check if user object has meaningful data
    if (!sourceUser || Object.keys(sourceUser).length === 0) {
        console.warn('⚠️ syncForm called with empty user object')
        return
    }
    
    // Update form state with mapped data
    // Use spread to trigger reactivity properly if needed, though direct assignment works with ref
    const mappedData = getFormData(sourceUser)
    editForm.value = { ...editForm.value, ...mappedData }
    
    console.log('✅ Form synced successfully. Gender:', editForm.value.gender)
}

// --- WATCHERS FOR STATE SYNC ---

// 1. Sync form whenever user data is fetched/updated from backend
watch(() => authStore.user, (newUser) => {
    if (newUser) {
        console.log('🔄 authStore.user updated, syncing form...')
        syncForm(newUser)
    }
}, { deep: true }) // removed immediate: true because we initialized state above

// 2. Sync form whenever we enter/exit edit mode
watch(isEditing, (newVal) => {
    if (newVal) {
        console.log('✏️ Entering edit mode, syncing form...')
        syncForm(authStore.user)
    }
})

// 3. Watch route changes to handle navigation between /profile and /profile-edit
watch(() => route.meta.editMode, (isEditMode) => {
    if (isEditMode) {
        isEditing.value = true
    } else {
        isEditing.value = false
    }
})

onMounted(async () => {
    const userId = route.query.userId
    
    if (userId && (authStore.isAdmin || authStore.isSupervisor)) {
        // Fetch specific user (Admin viewing someone else)
        try {
            isLoading.value = true
            const { useUsersStore } = await import('@/stores/users')
            const usersStore = useUsersStore()
            
            // If users are already in store, find it
            let targetUser = usersStore.users.find(u => String(u.user_id || u.id) === String(userId))
            
            if (!targetUser) {
                await usersStore.fetchUsers()
                targetUser = usersStore.users.find(u => String(u.user_id || u.id) === String(userId))
            }
            
            if (targetUser) {
                targetUserProfile.value = targetUser
                syncForm(targetUser)
            }
        } catch (e) {
            console.error('Failed to fetch specific user:', e)
        } finally {
            isLoading.value = false
        }
    } else {
        // VIEWING OWN PROFILE
        // Always force fetch from backend to ensure we have the latest fields (passport, gender, etc)
        // even if authStore.user is already partially populated.
        try {
            isLoading.value = true
            await authStore.fetchUser()
            console.log('✅ Fresh user data fetched in Profile onMounted')
            
            // Explicitly sync form after fetch to ensure fields are populated
            if (authStore.user) {
                syncForm(authStore.user)
            }
        } catch (error) {
            console.error('Failed to fetch user data on mount:', error)
        } finally {
            isLoading.value = false
        }
    }
    
    // Detect edit mode from route params or meta
    if (route.query.edit === 'true' || route.meta.editMode) {
        isEditing.value = true
    }
})

const toggleEdit = () => {
    // If cancelling, revert changes (syncForm)
    if (isEditing.value) {
        syncForm()
        message.value = { type: '', text: '' }
        // Optional: Update URL to remove editing state if desired
        // router.push({ name: 'profile' }) 
    } else {
        // If entering edit mode, syncForm (clean slate) - though watcher handles this mostly
        syncForm()
    }
    isEditing.value = !isEditing.value
}

const handleSave = async () => {
    isLoading.value = true
    message.value = { type: '', text: '' }
    try {
        const userId = route.query.userId
        
        // ============================================
        // CRITICAL: Gender ENUM Validation
        // ============================================
        console.log('=== GENDER VALIDATION START ===')
        console.log('Raw gender value from form:', editForm.value.gender)
        console.log('Type of gender value:', typeof editForm.value.gender)
        
        // Step 1: Convert to string and uppercase
        let genderValue = editForm.value.gender
        if (genderValue) {
            genderValue = String(genderValue).toUpperCase()
        }
        console.log('After uppercase conversion:', genderValue)
        
        // Step 2: Validate and set to MALE or FEMALE only
        let validGender = 'MALE' // Default fallback
        if (genderValue === 'MALE') {
            validGender = 'MALE'
        } else if (genderValue === 'FEMALE') {
            validGender = 'FEMALE'
        } else if (genderValue === 'M' || genderValue === 'MALE') {
            validGender = 'MALE'
        } else if (genderValue === 'F' || genderValue === 'FEMALE') {
            validGender = 'FEMALE'
        } else {
            console.warn('⚠️ Invalid gender value detected:', genderValue, '- Defaulting to MALE')
            validGender = 'MALE'
        }
        
        console.log('✅ Final validated gender:', validGender)
        console.log('=== GENDER VALIDATION END ===')
        
        // ============================================
        // BULLETPROOF: Force gender to be EXACTLY 'MALE' or 'FEMALE'
        // ============================================
        const FINAL_GENDER = validGender === 'FEMALE' ? 'FEMALE' : 'MALE'
        console.log('🔒 FINAL_GENDER (hardcoded):', FINAL_GENDER)
        console.log('🔒 FINAL_GENDER type:', typeof FINAL_GENDER)
        console.log('🔒 FINAL_GENDER === "MALE":', FINAL_GENDER === 'MALE')
        console.log('🔒 FINAL_GENDER === "FEMALE":', FINAL_GENDER === 'FEMALE')
        
        // Prepare clean payload with all unified fields
        const payload = {
            full_name: editForm.value.full_name,
            email: editForm.value.email,
            phone_number: editForm.value.phone_number,
            passport_name: editForm.value.passport_name,
            passport_number: editForm.value.passport_number,
            nationality: editForm.value.nationality,
            gender: FINAL_GENDER, // ← HARDCODED 'MALE' or 'FEMALE' - IMPOSSIBLE to be lowercase
            date_of_birth: editForm.value.date_of_birth,
            emergency_call: editForm.value.emergency_call,
            notes: editForm.value.notes,
            passport_img: editForm.value.passport_img,
            visa_img: editForm.value.visa_img,
            current_password: editForm.value.current_password,
            new_password: editForm.value.new_password,
            new_password_confirmation: editForm.value.new_password_confirmation
        }
        
        // ============================================
        // DETAILED PAYLOAD LOGGING
        // ============================================
        console.log('=== SENDING PAYLOAD ===')
        console.log('Sending Payload:', payload)
        console.log('Payload.gender specifically:', payload.gender)
        console.log('Payload.gender type:', typeof payload.gender)
        console.log('Payload.gender length:', payload.gender?.length)
        console.log('Payload.gender character codes:', payload.gender?.split('').map(c => c.charCodeAt(0)))
        console.log('Payload.gender === "MALE":', payload.gender === 'MALE')
        console.log('Payload.gender === "FEMALE":', payload.gender === 'FEMALE')
        console.log('Payload.gender === "MALE":', payload.gender === 'MALE')
        console.log('Payload.gender === "FEMALE":', payload.gender === 'FEMALE')
        console.log('Is uppercase MALE:', payload.gender === 'MALE' && payload.gender.toUpperCase() === payload.gender)
        console.log('Is uppercase FEMALE:', payload.gender === 'FEMALE' && payload.gender.toUpperCase() === payload.gender)
        console.log('======================')
        
        let response;
        
        if (userId && (authStore.isAdmin || authStore.isSupervisor)) {
            console.log('🔧 Admin editing user:', userId)
            const { useUsersStore } = await import('@/stores/users')
            const usersStore = useUsersStore()
            response = await usersStore.updateUser(userId, payload)
            
            console.log('Admin update response:', response)
            
            // Force refresh of target user data
            await usersStore.fetchUsers()
            const updatedUser = usersStore.users.find(u => String(u.user_id || u.id) === String(userId))
            if (updatedUser) {
                targetUserProfile.value = updatedUser
                syncForm(updatedUser)
            }
        } else {
            console.log('👤 Self-profile update')
            response = await authStore.updateProfile(payload)
            console.log('Self-update response:', response)
            
            // Force complete refresh of user data
            await authStore.fetchUser()
            
            // Re-sync form with fresh data
            syncForm(authStore.user)
            
            console.log('Updated user data:', authStore.user)
        }
        
        message.value = { type: 'success', text: 'تم تحديث بيانات الملف بنجاح ✓' }
        isEditing.value = false
        
        // Clear passwords for safety
        editForm.value.current_password = ''
        editForm.value.new_password = ''
        editForm.value.new_password_confirmation = ''
        
        // Clear file inputs
        editForm.value.passport_img = null
        editForm.value.visa_img = null
    } catch (e) {
        console.error('❌ ============================================')
        console.error('❌ Profile Update Failed in Profile.vue')
        console.error('❌ ============================================')
        console.error('❌ Update failed:', e)
        console.error('❌ Error response:', e.response?.data)
        console.error('❌ Error status:', e.response?.status)
        console.error('❌ Error message:', e.response?.data?.message)
        
        // رسالة خطأ مفصلة للمستخدم
        let userErrorMessage = 'عذراً، حدث خطأ أثناء التحديث.'
        
        if (e.response?.data?.errors) {
            console.error('❌ ============================================')
            console.error('❌ Validation Errors from Backend:')
            console.error('❌ ============================================')
            console.error('❌ All validation errors:', e.response.data.errors)
            
            // طباعة كل خطأ على حدة
            Object.keys(e.response.data.errors).forEach(field => {
                console.error(`❌ Field [${field}]:`, e.response.data.errors[field])
            })
            
            // معالجة خاصة لخطأ الجندر
            if (e.response.data.errors.gender) {
                console.error('❌ ⚠️ GENDER VALIDATION ERROR:', e.response.data.errors.gender)
                console.error('❌ ⚠️ This means the backend rejected the gender value')
                console.error('❌ ⚠️ Check that FINAL_GENDER is uppercase MALE or FEMALE')
                userErrorMessage = 'خطأ في حقل الجنس. يجب أن يكون ذكر أو أنثى.'
            }
            
            // معالجة خاصة لحقول الجواز
            if (e.response.data.errors.passport_name) {
                console.error('❌ ⚠️ PASSPORT_NAME ERROR:', e.response.data.errors.passport_name)
                userErrorMessage = 'خطأ في اسم الجواز. تأكد من إدخال الاسم بشكل صحيح.'
            }
            
            if (e.response.data.errors.passport_number) {
                console.error('❌ ⚠️ PASSPORT_NUMBER ERROR:', e.response.data.errors.passport_number)
                userErrorMessage = 'خطأ في رقم الجواز. تأكد من إدخال رقم صحيح.'
            }
            
            // معالجة خاصة لكلمة المرور
            if (e.response.data.errors.current_password) {
                console.error('❌ ⚠️ PASSWORD ERROR:', e.response.data.errors.current_password)
                userErrorMessage = 'كلمة المرور الحالية غير صحيحة.'
            }
            
            // إذا كان هناك أخطاء متعددة
            const errorCount = Object.keys(e.response.data.errors).length
            if (errorCount > 1) {
                userErrorMessage = `يوجد ${errorCount} أخطاء في البيانات المدخلة. تحقق من الحقول المميزة.`
            }
        } else if (e.response?.data?.message) {
            userErrorMessage = e.response.data.message
        }
        
        console.error('❌ ============================================')
        
        message.value = { 
            type: 'error', 
            text: userErrorMessage
        }
    } finally {
        isLoading.value = false
    }
}

// PERMISSIONS LOGIC (صلاحيات المستخدمين)
const canEditProfile = computed(() => authStore.isAdmin || authStore.isSupervisor || authStore.isPilgrim)

const displayedUser = computed(() => targetUserProfile.value || authStore.user || {})

</script>

<template>
  <div class="h-full flex flex-col p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
    
    <!-- DASHBOARD DECORATION -->
    <div class="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none -z-10">
        <div class="absolute top-[10%] left-[5%] w-[30%] h-[30%] bg-[#E6D2B5]/10 rounded-full blur-[100px]"></div>
        <div class="absolute bottom-[10%] right-[5%] w-[40%] h-[40%] bg-[#D4AF37]/5 rounded-full blur-[100px]"></div>
    </div>

    <!-- HEADER LOGIC -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10 flex-shrink-0">
      <div>
        <h1 class="text-4xl font-black text-[#3E2723] tracking-tight drop-shadow-sm">الملف الشخصي</h1>
        <p class="text-[#8D6E63] font-bold text-sm mt-2 flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-[#D4AF37]"></span>
            إدارة بياناتك وصلاحياتك في رحاب نُسك
        </p>
      </div>
      
      <div class="flex gap-4">
        <!-- Edit Profile Link -->
        <router-link 
          v-if="canEditProfile && !isEditing" 
          to="/profile-edit"
          class="contents"
        >
          <Button 
            class="rounded-[1.25rem] px-8 h-12 font-black transition-all shadow-xl active:scale-95 bg-[#D4AF37] hover:bg-[#B59124] text-white border-none"
          >
            <Edit3 class="ml-2 h-5 w-5" />
            تعديل الملف الشخصي
          </Button>
        </router-link>

        <Button 
          v-if="isEditing"
          @click="toggleEdit" 
          variant="outline"
          class="rounded-[1.25rem] px-8 h-12 font-black transition-all shadow-xl active:scale-95 border border-[#E6D2B5]/60 bg-white/50 text-[#3E2723]"
        >
          إلغاء التعديل
        </Button>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 flex-grow overflow-hidden">
      
      <!-- PROFILE SIDEBAR CARD -->
      <div class="lg:col-span-4 space-y-8 animate-in fade-in slide-in-from-right-10 duration-1000 delay-200 overflow-y-auto custom-scroll pr-2">
        <Card class="bg-white/40 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[3rem] shadow-2xl overflow-hidden group">
          <CardHeader class="flex flex-col items-center pt-12 pb-8">
            <div class="relative group">
              <Avatar class="h-36 w-36 border-4 border-white ring-4 ring-[#E6D2B5]/30 shadow-[0_0_40px_rgba(230,210,181,0.4)] transition-transform duration-700 group-hover:scale-105">
                <AvatarImage v-if="displayedUser.photo" :src="getImageUrl(displayedUser.photo)" />
                <AvatarFallback class="bg-gradient-to-br from-[#E6D2B5] to-[#C3A988] text-[#3E2723] text-5xl font-black">
                  {{ displayedUser.full_name?.charAt(0) || 'U' }}
                </AvatarFallback>
              </Avatar>
              <div class="absolute bottom-1 right-1 bg-[#D4AF37] p-2 rounded-full shadow-lg border-2 border-white text-white hover:scale-110 transition-transform cursor-pointer">
                <Camera class="h-4 w-4" />
              </div>
            </div>
            <CardTitle class="mt-8 text-2xl font-black text-[#3E2723]">{{ displayedUser.full_name }}</CardTitle>
            <div class="mt-3 bg-[#3E2723] px-5 py-1.5 rounded-full shadow-lg">
                <span class="text-[#E6D2B5] font-black text-[10px] uppercase tracking-widest">
                   {{ displayedUser.role === 'ADMIN' ? 'مدير منصة نُسك' : (displayedUser.role === 'PILGRIM' || displayedUser.role === 'USER' ? 'مستخدم (معتمر)' : (authStore.roleLabel || 'عضو')) }}
                </span>
            </div>
          </CardHeader>

          <CardContent class="px-10 pb-10 space-y-6">
            <Separator class="bg-[#E6D2B5]/40 mb-6" />
            
            <div class="flex items-center gap-5 text-[#3E2723] bg-white/30 p-4 rounded-3xl border border-white/40">
              <div class="bg-[#D4AF37]/10 p-2.5 rounded-2xl">
                <Mail class="h-5 w-5 text-[#D4AF37]" />
              </div>
              <div class="flex flex-col">
                <span class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter">البريد الإلكتروني</span>
                <span class="font-bold text-sm">{{ displayedUser.email }}</span>
              </div>
            </div>

            <div class="flex items-center gap-5 text-[#3E2723] bg-white/30 p-4 rounded-3xl border border-white/40">
              <div class="bg-[#D4AF37]/10 p-2.5 rounded-2xl">
                <Phone class="h-5 w-5 text-[#D4AF37]" />
              </div>
              <div class="flex flex-col">
                <span class="text-[10px] font-black text-[#C3A988] uppercase tracking-tighter">رقم الجوال</span>
                <span class="font-bold text-sm" dir="ltr">{{ displayedUser.phone_number || 'غير مسجل' }}</span>
              </div>
            </div>
          </CardContent>
          
          <CardFooter class="bg-gradient-to-r from-[#3E2723]/5 to-[#D4AF37]/5 px-10 py-5 border-t border-[#E6D2B5]/20 flex items-center justify-center">
             <div class="flex items-center text-[10px] font-black text-[#8D6E63] gap-2 uppercase tracking-wide">
               <ShieldCheck class="h-4 w-4 text-[#D4AF37]" />
               نظام نُسك للأمان والجودة
             </div>
          </CardFooter>
        </Card>

        <!-- SECURITY STATUS BADGE -->
        <Card v-if="authStore.isAdmin" class="bg-gradient-to-br from-[#3E2723] to-[#2C241B] text-white border-none rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden group">
           <div class="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-5 pointer-events-none"></div>
           <div class="relative z-10">
               <h4 class="font-black flex items-center gap-3 mb-3 text-lg">
                 <ShieldCheck class="h-6 w-6 text-[#D4AF37]" />
                 صلاحيات الإدارة الكاملة
               </h4>
               <p class="text-[11px] text-[#E6D2B5]/80 leading-relaxed font-bold uppercase tracking-[0.1em]">
                 حسابك يمتلك وصولاً كاملاً إلى قاعدة البيانات، إدارة الباقات، وتقارير المعتمرين. يرجى الحفاظ على سرية الدخول.
               </p>
           </div>
        </Card>
      </div>

      <!-- MAIN CONFIGURATION CARD -->
      <div class="lg:col-span-8 flex flex-col min-h-0 animate-in fade-in slide-in-from-left-10 duration-1000 delay-400">
        <Card class="bg-white/40 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[3.5rem] shadow-2xl overflow-hidden flex flex-col h-full relative transition-all duration-500">
          
          <CardHeader class="border-b border-[#E6D2B5]/20 px-12 py-10 bg-white/20 flex-shrink-0">
            <div class="flex items-center justify-between">
               <div>
                  <CardTitle class="text-3xl font-black text-[#3E2723]">بيانات الحساب</CardTitle>
                  <CardDescription class="font-bold text-[#8D6E63] mt-1 italic">تعديل معلوماتك وربطها بخدمات العمرة</CardDescription>
               </div>
               <div class="bg-[#E6D2B5]/30 p-3 rounded-full border border-white">
                  <Info class="h-6 w-6 text-[#D4AF37]" />
               </div>
            </div>
          </CardHeader>

          <CardContent class="p-0 flex-1 relative flex flex-col overflow-hidden">
             <!-- FEEDBACK ALERTS -->
             <div v-if="message.text" :class="[
                'm-6 p-6 rounded-3xl border flex items-center text-sm font-black animate-in fade-in slide-in-from-top-4 duration-500 shadow-lg z-20',
                message.type === 'success' ? 'bg-green-50/80 backdrop-blur-sm border-green-200 text-green-800' : 'bg-red-50/80 backdrop-blur-sm border-red-200 text-red-800'
              ]" style="font-family: 'Somar Sans', sans-serif !important;">
                <CheckCircle2 v-if="message.type === 'success'" class="ml-3 h-6 w-6 text-green-600" />
                <ShieldAlert v-else class="ml-3 h-6 w-6 text-red-600" />
                <span class="flex-1">{{ message.text }}</span>
             </div>

             <!-- SCROLLABLE BODY CONTAINER -->
             <div class="flex-1 overflow-y-auto custom-scroll p-12 pt-6">
                <!-- STABLE VIEW MODE -->
                <div v-if="!isEditing" class="space-y-10 animate-in fade-in duration-700">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-10">
                       <div class="space-y-3">
                          <Label class="text-[#C3A988] font-black text-[11px] uppercase tracking-widest mr-2">الاسم الكامل</Label>
                          <div class="p-4 bg-white/60 rounded-3xl border border-[#E6D2B5]/30 shadow-inner group transition-all">
                            <p class="text-[#3E2723] font-black text-xl flex items-center gap-3">
                                <User class="h-6 w-6 text-[#D4AF37]/50" />
                                {{ displayedUser.full_name }}
                            </p>
                          </div>
                       </div>
                       <div class="space-y-3">
                          <Label class="text-[#C3A988] font-black text-[11px] uppercase tracking-widest mr-2">رقم الجوال المسجل</Label>
                          <div class="p-4 bg-white/60 rounded-3xl border border-[#E6D2B5]/30 shadow-inner">
                            <p class="text-[#3E2723] font-black text-xl flex items-center gap-3" dir="ltr">
                                <Phone class="h-6 w-6 text-[#D4AF37]/50" />
                                {{ displayedUser.phone_number || '---' }}
                            </p>
                          </div>
                       </div>
                    </div>
                    
                    <div class="space-y-3">
                       <Label class="text-[#C3A988] font-black text-[11px] uppercase tracking-widest mr-2">عنوان البريد الإلكتروني</Label>
                       <div class="p-4 bg-[#3E2723]/5 rounded-3xl border border-dashed border-[#E6D2B5]">
                         <p class="text-[#3E2723] font-black text-xl flex items-center gap-3">
                             <Mail class="h-6 w-6 text-[#D4AF37]/50" />
                             {{ displayedUser.email }}
                         </p>
                       </div>
                    </div>

                    <div class="bg-gradient-to-l from-[#3E2723] to-[#2C241B] p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
                       <div class="absolute -right-10 -bottom-10 opacity-10">
                           <Lock class="h-40 w-40 text-white" />
                       </div>
                       <div class="relative z-10 flex items-start gap-6">
                           <div class="bg-[#D4AF37] p-4 rounded-3xl shadow-glow">
                             <Lock class="h-8 w-8 text-white" />
                           </div>
                           <div>
                               <h4 class="font-black text-[#E6D2B5] text-lg mb-2">إعدادات الأمان والخصوصية</h4>
                               <p class="text-xs text-white/70 font-bold leading-relaxed">
                                 يتم حفظ جميع كلمات المرور بشكل مشفر (Hash) ولا يمكن استعادتها حتى من قبل المشرفين. لضمان أمان رحلتك، يرجى تحديث كلمة المرور بشكل دوري.
                               </p>
                           </div>
                       </div>
                    </div>
                </div>

                <!-- EDIT MODE FORM -->
                <div v-if="isLoading && !editForm.full_name" class="flex flex-col items-center justify-center py-20 animate-in fade-in duration-300">
                    <Loader2 class="h-10 w-10 text-[#D4AF37] animate-spin mb-4" />
                    <p class="text-[#8D6E63] font-black text-sm">جاري تحميل بيانات الملف الشخصي...</p>
                </div>

                <form v-else id="profile-edit-form" @submit.prevent="handleSave" class="space-y-8 animate-in fade-in slide-in-from-bottom-10 duration-700">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <!-- Basic Info Section -->
                        <div class="space-y-3">
                           <Label class="font-black text-[#3E2723] mr-4 text-xs tracking-tighter uppercase">الاسم بالكامل</Label>
                           <div class="relative group">
                              <User class="absolute right-5 top-1/2 -translate-y-1/2 h-6 w-6 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                              <Input v-model="editForm.full_name" class="h-16 pr-14 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-lg font-black shadow-sm" />
                           </div>
                        </div>
                        <div class="space-y-3">
                           <Label class="font-black text-[#3E2723] mr-4 text-xs tracking-tighter uppercase">رقم الجوال</Label>
                           <div class="relative group">
                              <Phone class="absolute right-5 top-1/2 -translate-y-1/2 h-6 w-6 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                              <Input v-model="editForm.phone_number" dir="ltr" class="h-16 pr-14 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-lg font-black shadow-sm" />
                           </div>
                        </div>

                        <div class="space-y-3">
                           <Label class="font-black text-[#3E2723] mr-4 text-xs tracking-tighter uppercase">البريد الإلكتروني</Label>
                           <div class="relative group">
                              <Mail class="absolute right-5 top-1/2 -translate-y-1/2 h-6 w-6 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                              <Input v-model="editForm.email" type="email" class="h-16 pr-14 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-lg font-black shadow-sm" />
                           </div>
                        </div>

                        <div class="space-y-3">
                           <Label class="font-black text-[#3E2723] mr-4 text-xs tracking-tighter uppercase">جنس المعتمر</Label>
                           <select v-model="editForm.gender" class="w-full h-16 bg-white/50 border border-[#E6D2B5]/60 rounded-[1.5rem] px-6 outline-none font-black text-lg focus:bg-white transition-all shadow-sm">
                               <option value="MALE" class="font-black">ذكر</option>
                               <option value="FEMALE" class="font-black">أنثى</option>
                           </select>
                        </div>

                        <!-- Pilgrim Specific Fields -->
                        <template v-if="authStore.isPilgrim || authStore.isAdmin">
                           <div class="space-y-3">
                              <Label class="font-black text-[#3E2723] mr-4 text-xs tracking-tighter uppercase">الاسم كاملاً كما في الجواز (L-Name)</Label>
                              <div class="relative group">
                                 <User class="absolute right-5 top-1/2 -translate-y-1/2 h-6 w-6 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                                 <Input v-model="editForm.passport_name" placeholder="Passport Full Name" class="h-16 pr-14 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-lg font-black shadow-sm" />
                              </div>
                           </div>
                           <div class="space-y-3">
                              <Label class="font-black text-[#3E2723] mr-4 text-xs tracking-tighter uppercase">رقم الجواز</Label>
                              <div class="relative group">
                                 <ShieldCheck class="absolute right-5 top-1/2 -translate-y-1/2 h-6 w-6 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                                 <Input v-model="editForm.passport_number" placeholder="أدخل رقم الجواز" class="h-16 pr-14 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-lg font-black shadow-sm" />
                              </div>
                           </div>
                           <div class="space-y-3">
                              <Label class="font-black text-[#3E2723] mr-4 text-xs tracking-tighter uppercase">الجنسية</Label>
                              <div class="relative group">
                                 <Info class="absolute right-5 top-1/2 -translate-y-1/2 h-6 w-6 text-[#C3A988] group-focus-within:text-[#D4AF37] transition-colors" />
                                 <Input v-model="editForm.nationality" placeholder="الجنسية" class="h-16 pr-14 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-lg font-black shadow-sm" />
                              </div>
                           </div>
                           <div class="space-y-3">
                              <Label class="font-black text-[#3E2723] mr-4 text-xs tracking-tighter uppercase">تاريخ الميلاد</Label>
                              <Input v-model="editForm.date_of_birth" type="date" class="h-16 px-6 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-lg font-black shadow-sm" />
                           </div>
                           
                           <div class="space-y-3">
                              <Label class="font-black text-[#3E2723] mr-4 text-xs tracking-tighter uppercase">رقم الطوارئ</Label>
                              <div class="relative group">
                                 <Phone class="absolute right-5 top-1/2 -translate-y-1/2 h-6 w-6 text-[#C3A988]" />
                                 <Input v-model="editForm.emergency_call" placeholder="اتصال الطوارئ" class="h-16 pr-14 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-lg font-black shadow-sm" />
                              </div>
                           </div>
                           
                           <div class="space-y-3 md:col-span-2">
                              <Label class="font-black text-[#3E2723] mr-4 text-xs tracking-tighter uppercase">ملاحظات إضافية</Label>
                              <Input v-model="editForm.notes" placeholder="أي ملاحظات طبية أو إدارية" class="h-16 px-6 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-lg font-black shadow-sm" />
                           </div>

                           <div class="space-y-3">
                              <Label class="font-black text-[#3E2723] mr-4 text-xs tracking-tighter uppercase">صورة الجواز</Label>
                              <div class="relative group">
                                 <Camera class="absolute right-5 top-1/2 -translate-y-1/2 h-6 w-6 text-[#C3A988]" />
                                 <Input type="file" @change="e => editForm.passport_img = e.target.files[0]" class="h-16 pr-14 pt-4 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-sm font-black shadow-sm" />
                              </div>
                              <div v-if="displayedUser.passport_img" class="mt-2 w-full h-32 rounded-xl overflow-hidden border border-[#E6D2B5]/30">
                                 <img :src="getImageUrl(displayedUser.passport_img)" class="w-full h-full object-cover" />
                              </div>
                           </div>
                           <div class="space-y-3">
                              <Label class="font-black text-[#3E2723] mr-4 text-xs tracking-tighter uppercase">صورة التأشيرة</Label>
                              <div class="relative group">
                                 <Camera class="absolute right-5 top-1/2 -translate-y-1/2 h-6 w-6 text-[#C3A988]" />
                                 <Input type="file" @change="e => editForm.visa_img = e.target.files[0]" class="h-16 pr-14 pt-4 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50 focus:bg-white text-sm font-black shadow-sm" />
                              </div>
                              <div v-if="displayedUser.visa_img" class="mt-2 w-full h-32 rounded-xl overflow-hidden border border-[#E6D2B5]/30">
                                 <img :src="getImageUrl(displayedUser.visa_img)" class="w-full h-full object-cover" />
                              </div>
                           </div>
                        </template>
                    </div>

                    <div class="py-4">
                        <Separator class="bg-[#E6D2B5]/30" />
                    </div>

                    <div class="space-y-6">
                       <div class="flex items-center gap-3 mb-4">
                           <Lock class="h-5 w-5 text-[#D4AF37]" />
                           <Label class="font-black text-[#3E2723] text-sm uppercase">تحديث كلمة المرور</Label>
                       </div>
                       
                       <div class="space-y-6 pb-10">
                          <div class="relative group">
                             <Lock class="absolute right-5 top-1/2 -translate-y-1/2 h-6 w-6 text-[#C3A988]" />
                             <Input v-model="editForm.current_password" type="password" placeholder="كلمة المرور الحالية للتأكيد" class="h-16 pr-14 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50" />
                          </div>
                          <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                             <div class="relative group">
                                <Lock class="absolute right-5 top-1/2 -translate-y-1/2 h-6 w-6 text-[#C3A988]" />
                                <Input v-model="editForm.new_password" type="password" placeholder="كلمة المرور الجديدة" class="h-16 pr-14 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50" />
                             </div>
                             <div class="relative group">
                                <Lock class="absolute right-5 top-1/2 -translate-y-1/2 h-6 w-6 text-[#C3A988]" />
                                <Input v-model="editForm.new_password_confirmation" type="password" placeholder="تأكيد الكلمة الجديدة" class="h-16 pr-14 rounded-[1.5rem] border-[#E6D2B5]/60 bg-white/50" />
                             </div>
                          </div>
                       </div>
                    </div>
                </form>
             </div>

             <!-- FIXED ACTION FOOTER -->
             <div v-if="isEditing" class="p-8 border-t border-[#E6D2B5]/20 bg-white/60 backdrop-blur-md flex justify-center flex-shrink-0 animate-in slide-in-from-bottom-4 duration-500">
                <Button 
                     form="profile-edit-form"
                     type="submit"
                     :disabled="isLoading"
                     class="w-full max-w-md h-16 rounded-[2rem] bg-gradient-to-l from-[#D4AF37] to-[#B59124] text-white font-black text-xl shadow-[0_15px_35px_rgba(212,175,55,0.3)] hover:shadow-[0_20px_45px_rgba(212,175,55,0.4)] transition-all active:scale-[0.97] glow-button flex items-center justify-center gap-3"
                   >
                     <template v-if="isLoading">
                         <Loader2 class="h-6 w-6 animate-spin" />
                         جاري حفظ التغييرات...
                     </template>
                     <template v-else>
                         حفظ التعديلات النهائية
                     </template>
                </Button>
             </div>
          </CardContent>

          <CardFooter v-if="!isEditing" class="bg-white/30 px-12 py-6 border-t border-[#E6D2B5]/20 flex justify-between items-center text-[10px] font-black text-[#8D6E63] uppercase tracking-wide flex-shrink-0">
              <span>آخر دخول للنظام: اليوم</span>
              <span class="text-[#D4AF37]">بوابة نُسك للمشمولين بالرعاية</span>
          </CardFooter>
        </Card>
      </div>
    </div>

  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@700;900&display=swap');

.shadow-glow {
  box-shadow: 0 0 20px rgba(212, 175, 55, 0.4);
}

.glow-button {
  transition: all 0.3s ease;
}

.glow-button:hover {
  filter: brightness(1.1);
  box-shadow: 0 0 40px rgba(212, 175, 55, 0.5);
}

@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

.animate-in {
  animation-duration: 0.8s;
  animation-fill-mode: both;
}

.delay-200 { animation-delay: 0.2s; }
.delay-400 { animation-delay: 0.4s; }

.custom-scroll::-webkit-scrollbar {
  width: 5px;
}
.custom-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scroll::-webkit-scrollbar-thumb {
  background: #E6D2B5;
  border-radius: 10px;
}
</style>
