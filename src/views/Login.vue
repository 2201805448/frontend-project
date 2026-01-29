<script setup>
import { ref } from 'vue'
import { onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { Eye, EyeOff, XCircle, ArrowLeft } from 'lucide-vue-next'
import Button from '@/components/ui/button/Button.vue'
import Input from '@/components/ui/input/Input.vue'
import Label from '@/components/ui/label/Label.vue'


import { getFcmToken } from '@/services/firebase.js'

const email = ref('')
const password = ref('')
const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()
const error = ref('')
const success = ref('')
const isLoading = ref(false)
const showPassword = ref(false)

const handleLogin = async () => {
  try {
    isLoading.value = true
    error.value = ''
    success.value = ''
    const response = await authStore.login({ email: email.value, password: password.value })
    success.value = response.message || 'تم تسجيل الدخول بنجاح'
    
    // Request FCM Token after login
    try {
      const fcmToken = await getFcmToken();
      if (fcmToken) {
        await authStore.saveFcmToken(fcmToken);
      }
    } catch (fcmErr) {
      console.error('Notification setup failed:', fcmErr);
    }

    const role = (response.user?.role || authStore.user?.role || '').toUpperCase()
    if (role === 'ADMIN') {
        router.push({ name: 'admin-dashboard' })
    } else if (role === 'USER') {
        router.push({ name: 'dashboard' })
    } else if (role === 'SUPERVISOR') {
        router.push({ name: 'dashboard' }) // Or specific supervisor dashboard if exists
    } else {
        router.push({ name: 'dashboard' }) // Default fallback
    }
  } catch (e) {
    error.value = e.response?.data?.message || 'تأكد من البيانات المدخلة'
  } finally {
    isLoading.value = false
  }
}

const handleGuest = () => {
    authStore.continueAsGuest()
    router.push('/packages')
}

const clearError = () => {
  error.value = ''
}

</script>

<template>
  <div class="min-h-screen flex flex-row lg:flex-row bg-white font-sans overflow-hidden" dir="rtl">
    <!-- RIGHT SIDE: THE IDENTITY (Hidden on Mobile) -->
    <div class="hidden lg:flex w-2/5 xl:w-[40%] bg-gradient-to-tr from-[#2C1810] via-[#3E2723] to-[#5D4037] relative flex-col items-center justify-center p-12 overflow-hidden border-l border-[#D4AF37]/30 shadow-2xl">
      <!-- Decorative Elements -->
      <div class="absolute top-0 right-0 w-full h-full pointer-events-none opacity-40">
        <div class="absolute -top-24 -right-24 w-96 h-96 bg-[#D4AF37]/15 rounded-full blur-[120px]"></div>
        <div class="absolute -bottom-24 -left-24 w-80 h-80 bg-[#8D6E63]/20 rounded-full blur-[100px]"></div>
      </div>

      <!-- Identity Content -->
      <div class="relative z-10 flex flex-col items-center animate-in zoom-in fade-in duration-1000">

        
        <!-- Text Content -->
        <div class="text-center space-y-4">
            <h1 class="text-6xl lg:text-7xl font-medium text-white tracking-tighter drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)]">نُسك</h1>
            <div class="h-1.5 w-20 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto rounded-full"></div>
            <p class="text-lg lg:text-xl text-[#E6D2B5] font-medium leading-relaxed opacity-95 tracking-wide px-4 leading-none">
                 رحلة العمر بروحانية واطمئنان
            </p>
        </div>
      </div>

      <!-- Footer Info -->
      <div class="absolute bottom-10 text-[#E6D2B5]/30 text-[10px] font-medium tracking-[0.3em] uppercase">
          EST. 2026 • NUSUK MANAGEMENT SYSTEM
      </div>
    </div>

    <!-- LEFT SIDE: THE ACTION -->
    <div class="w-full lg:w-3/5 xl:w-[55%] flex items-center justify-center p-6 sm:p-20 bg-white relative">
        <div class="w-full max-w-md space-y-10 animate-in slide-in-from-left-12 fade-in duration-1000">
            <!-- Header -->
            <div class="space-y-3">
                <h2 class="text-4xl font-medium text-[#3E2723]">تسجيل الدخول</h2>
                <p class="text-[#8D6E63] font-normal text-lg">مرحباً بك مجدداً، يرجى إدخال بياناتك للمتابعة.</p>
            </div>

            <!-- Form -->
            <form @submit.prevent="handleLogin" class="space-y-6">
                <div class="space-y-5">
                    <div class="space-y-2">
                        <Label class="text-sm font-medium text-[#3E2723] mr-1">البريد الإلكتروني</Label>
                        <Input 
                            type="email" 
                            v-model="email" 
                            placeholder="mail@example.com"
                            required
                            @input="clearError"
                            class="h-14 rounded-2xl border-[#E6D2B5]/40 bg-[#FDFCF5] focus:bg-white focus:ring-4 focus:ring-[#D4AF37]/5 transition-all text-lg font-normal"
                        />
                    </div>

                    <div class="space-y-2">
                        <Label class="text-sm font-medium text-[#3E2723] mr-1">كلمة المرور</Label>
                        <div class="relative">
                            <Input 
                                :type="showPassword ? 'text' : 'password'" 
                                v-model="password" 
                                placeholder="••••••••"
                                required
                                @input="clearError"
                                class="h-14 rounded-2xl border-[#E6D2B5]/40 bg-[#FDFCF5] focus:bg-white focus:ring-4 focus:ring-[#D4AF37]/5 transition-all text-lg font-normal pl-12"
                            />
                            <button 
                                type="button"
                                @click="showPassword = !showPassword"
                                class="absolute left-4 top-1/2 -translate-y-1/2 text-[#C3A988] hover:text-[#3E2723] transition-colors"
                            >
                                <component :is="showPassword ? EyeOff : Eye" class="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Remember & Forgot -->
                <div class="flex items-center justify-between px-1">
                    <div class="flex items-center gap-2 group cursor-pointer">
                        <div class="w-5 h-5 border-2 border-[#E6D2B5] rounded-md flex items-center justify-center transition-colors group-hover:border-[#3E2723]">
                            <div class="w-2.5 h-2.5 bg-[#3E2723] rounded-sm opacity-0 group-hover:opacity-20"></div>
                        </div>
                        <span class="text-sm font-medium text-[#8D6E63]">تذكرني</span>
                    </div>
                    <router-link to="/forgot-password" class="text-sm font-medium text-[#D4AF37] hover:text-[#3E2723] transition-colors">نسيت كلمة المرور؟</router-link>
                </div>

                <!-- Error Display -->
                <div v-if="error" class="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-sm font-medium flex items-center gap-3 animate-in shake duration-500">
                    <XCircle class="w-5 h-5" />
                    {{ error }}
                </div>

                <!-- Submit Button -->
                <Button 
                    type="submit" 
                    :disabled="isLoading"
                    class="w-full h-15 rounded-2xl bg-[#3E2723] text-white text-xl font-medium shadow-[0_15px_30px_-10px_rgba(62,39,35,0.4)] transition-all hover:bg-[#2C1810] hover:scale-[1.02] active:scale-[0.98] py-8"
                >
                    <span v-if="!isLoading">تسجيل الدخول</span>
                    <span v-else class="flex items-center gap-2">جاري التحقق...</span>
                </Button>

                <!-- Footer Links -->
                <div class="pt-6 text-center">
                    <p class="text-[#8D6E63] font-normal">
                        ليس لديك حساب؟ 
                        <router-link to="/register" class="text-[#D4AF37] font-medium hover:underline mr-1">أنشئ حساباً جديداً</router-link>
                    </p>
                </div>

                <!-- Guest Access (Optional but kept for functionality) -->
                <div class="pt-4 flex justify-center">
                   <button 
                        type="button"
                        @click="handleGuest"
                        class="text-sm font-medium text-[#C3A988] hover:text-[#3E2723] flex items-center gap-2 py-2 px-4 rounded-lg hover:bg-[#FDFCF5] transition-all"
                    >
                        <span>المتابعة كزائر سريع</span>
                        <ArrowLeft class="w-4 h-4" />
                    </button>
                </div>
            </form>
        </div>

        <!-- Decorative Floating Elements for Left Side -->
        <div class="absolute top-10 left-10 opacity-20 hidden sm:block">
            <div class="w-20 h-20 border border-[#D4AF37] rounded-full"></div>
        </div>
        <div class="absolute bottom-10 right-10 opacity-20 hidden sm:block">
            <div class="w-32 h-32 border-2 border-[#E6D2B5] rounded-3xl rotate-12"></div>
        </div>
    </div>
  </div>
</template>
