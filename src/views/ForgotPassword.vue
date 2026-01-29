<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRight, Mail, XCircle } from 'lucide-vue-next'
import Button from '@/components/ui/button/Button.vue'
import Input from '@/components/ui/input/Input.vue'
import Label from '@/components/ui/label/Label.vue'


const email = ref('')
const router = useRouter()
const message = ref('')
const error = ref('')
const isLoading = ref(false)

const handleReset = async () => {
    try {
        isLoading.value = true
        error.value = ''
        message.value = ''
        // Logic to send reset code would go here
        // simulate delay
        await new Promise(resolve => setTimeout(resolve, 1000))
        message.value = `إذا كان الحساب موجوداً للبريد ${email.value}، فقد تم إرسال رمز إعادة التعيين.`
    } catch (e) {
        error.value = 'حدث خطأ أثناء إرسال الرمز. يرجى المحاولة لاحقاً.'
    } finally {
        isLoading.value = false
    }
}
</script>

<template>
  <div class="min-h-screen flex flex-row lg:flex-row bg-white font-sans overflow-hidden" dir="rtl">
    <!-- RIGHT SIDE: THE IDENTITY (Shared with Login) -->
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
                <router-link to="/login" class="flex items-center gap-2 text-[#D4AF37] hover:text-[#3E2723] transition-colors mb-6 group">
                    <ArrowRight class="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    <span class="text-sm font-medium">العودة لتسجيل الدخول</span>
                </router-link>
                <h2 class="text-4xl font-medium text-[#3E2723]">استعادة كلمة المرور</h2>
                <p class="text-[#8D6E63] font-normal text-lg">أدخل بريدك الإلكتروني وسنرسل لك رمزاً لإعادة التعيين.</p>
            </div>

            <!-- Form -->
            <form @submit.prevent="handleReset" class="space-y-8">
                <div class="space-y-2">
                    <Label class="text-sm font-medium text-[#3E2723] mr-1">البريد الإلكتروني</Label>
                    <div class="relative">
                        <Input 
                            type="email" 
                            v-model="email" 
                            placeholder="mail@example.com"
                            required
                            class="h-14 rounded-2xl border-[#E6D2B5]/40 bg-[#FDFCF5] focus:bg-white focus:ring-4 focus:ring-[#D4AF37]/5 transition-all text-lg font-normal pl-4 pr-12"
                        />
                        <Mail class="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#C3A988]" />
                    </div>
                </div>

                <!-- Feedback Display -->
                <div v-if="message" class="bg-green-50 border border-green-100 text-green-600 p-5 rounded-2xl text-sm font-medium animate-in slide-in-from-top-2 leading-relaxed">
                    {{ message }}
                </div>
                <div v-if="error" class="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl text-sm font-medium flex items-center gap-3 animate-in shake duration-500">
                    <XCircle class="w-5 h-5" />
                    {{ error }}
                </div>

                <!-- Submit Button -->
                <div class="space-y-4">
                    <Button 
                        type="submit" 
                        :disabled="isLoading || !!message"
                        class="w-full h-15 rounded-2xl bg-[#3E2723] text-white text-xl font-medium shadow-[0_15px_30px_-10px_rgba(62,39,35,0.4)] transition-all hover:bg-[#2C1810] hover:scale-[1.02] active:scale-[0.98] py-8"
                    >
                        <span v-if="!isLoading">إرسال رمز إعادة التعيين</span>
                        <span v-else class="flex items-center gap-2">جاري المعالجة...</span>
                    </Button>
                </div>
            </form>
        </div>

        <!-- Decorative Floating Elements -->
        <div class="absolute top-10 left-10 opacity-20 hidden sm:block">
            <div class="w-20 h-20 border border-[#D4AF37] rounded-full"></div>
        </div>
        <div class="absolute bottom-10 right-10 opacity-20 hidden sm:block">
            <div class="w-32 h-32 border-2 border-[#E6D2B5] rounded-3xl rotate-12"></div>
        </div>
    </div>
  </div>
</template>
