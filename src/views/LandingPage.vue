<script setup>
import { useRouter } from 'vue-router'
import { ArrowRight, LogIn, Users, Hotel, Bus, BookOpen, QrCode, Shield, Smartphone } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import Button from '@/components/ui/button/Button.vue'


const authStore = useAuthStore()

const router = useRouter()

const navigateTo = (route) => {
  router.push(route)
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-[#2C241B] via-[#3E2723] to-[#1A1613] text-[#FDFCF5] font-sans selection:bg-[#D4AF37]/30" dir="rtl">
    
    <!-- DECORATIVE BACKGROUND ELEMENTS -->
    <div class="fixed inset-0 overflow-hidden pointer-events-none">
        <div class="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-[#D4AF37]/10 rounded-full blur-[120px]"></div>
        <div class="absolute top-[30%] right-[0%] w-[35%] h-[50%] bg-[#8D6E63]/10 rounded-full blur-[100px]"></div>
        <div class="absolute -bottom-[10%] left-[20%] w-[50%] h-[40%] bg-[#D4AF37]/5 rounded-full blur-[120px]"></div>
    </div>

    <!-- NAVBAR -->
    <nav class="relative z-50 w-full px-6 py-6 md:px-12 flex items-center justify-between">
      <div class="flex items-center gap-4 cursor-pointer group" @click="navigateTo({ name: 'landing' })">

        <span class="text-2xl font-medium bg-clip-text text-transparent bg-gradient-to-l from-[#E6D2B5] to-[#FDFCF5] hidden md:block">
          نسك
        </span>
      </div>

      <div class="flex items-center gap-4">
        <!-- Guest Access -->
        <button 
          @click="navigateTo({ name: 'packages' })" 
          class="hidden md:block text-[#E6D2B5] hover:text-[#FFFDD0] font-medium transition-colors text-sm"
        >
          تصفح الباقات
        </button>

        <!-- Login / Dashboard Button -->
        <template v-if="authStore.isAuthenticated">
             <Button 
              variant="outline"
              @click="navigateTo({ name: 'dashboard' })"
              class="bg-white/5 border-[#E6D2B5]/30 text-[#E6D2B5] hover:bg-[#E6D2B5] hover:text-[#3E2723] hover:border-[#E6D2B5] transition-all duration-300 rounded-xl px-6 h-10 md:h-11 font-medium shadow-[0_0_15px_rgba(230,210,181,0.1)] hover:shadow-[0_0_25px_rgba(230,210,181,0.4)]"
            >
              <Users class="w-4 h-4 ml-2" />
              لوحة التحكم
            </Button>
        </template>
        <template v-else>
            <Button 
              variant="outline"
              @click="navigateTo({ name: 'login' })"
              class="bg-white/5 border-[#E6D2B5]/30 text-[#E6D2B5] hover:bg-[#E6D2B5] hover:text-[#3E2723] hover:border-[#E6D2B5] transition-all duration-300 rounded-xl px-6 h-10 md:h-11 font-medium shadow-[0_0_15px_rgba(230,210,181,0.1)] hover:shadow-[0_0_25px_rgba(230,210,181,0.4)]"
            >
              <LogIn class="w-4 h-4 ml-2" />
              تسجيل الدخول
            </Button>
        </template>
      </div>
    </nav>

    <!-- HERO SECTION -->
    <section class="relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-100px)] px-4 text-center pb-20">
      
      <!-- Hero Content -->
      <div class="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
        
        <div class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-md mb-4 shadow-lg hover:bg-white/10 transition-colors cursor-default">
          <span class="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse"></span>
          <span class="text-sm md:text-base text-[#E6D2B5] font-normal">بوابتك لخدمات الحج والعمرة</span>
        </div>

        <h1 class="text-5xl md:text-7xl lg:text-8xl font-normal tracking-tight leading-tight drop-shadow-2xl">
          <span class="block text-[#FDFCF5]">رحلة العمر</span>
          <span class="block bg-clip-text text-transparent bg-gradient-to-r from-[#C3A988] via-[#E6D2B5] to-[#C3A988] mt-2">
            تبدأ من هنا
          </span>
        </h1>

        <p class="text-lg md:text-2xl text-[#F0EAD6]/80 max-w-2xl mx-auto leading-relaxed">
          نقدم لك تجربة رقمية شاملة لإدارة رحلة الحج والعمرة بكل يسر وسهولة، مع خدمات متميزة تليق بضيوف الرحمن.
        </p>

        <div class="flex flex-col md:flex-row items-center justify-center gap-4 mt-8 pt-4">
          <Button 
            @click="navigateTo({ name: 'register' })"
            class="w-full md:w-auto text-lg h-14 px-10 rounded-2xl bg-gradient-to-r from-[#E6D2B5] to-[#C3A988] text-[#3E2723] border-none shadow-lg 
            transition-all duration-300 transform
            hover:from-[#F0E0C8] hover:to-[#D4BA99]
            hover:shadow-[0_0_35px_rgba(230,210,181,0.4)] hover:scale-105 active:scale-95 font-medium tracking-wide"
          >
            ابدأ رحلتك الآن
          </Button>
          
          <Button 
            variant="ghost" 
            @click="navigateTo({ name: 'packages' })"
            class="w-full md:w-auto text-lg h-14 px-8 rounded-2xl text-[#E6D2B5] hover:bg-white/5 hover:text-[#FFFDD0] transition-all border border-transparent hover:border-white/10"
          >
            استكشف الخدمات
            <ArrowRight class="w-5 h-5 mr-2" />
          </Button>
        </div>

      </div>

      <!-- Stats / Features Quick Look -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12 mt-20 md:mt-32 max-w-5xl w-full border-t border-white/10 pt-10 px-4">
        <div class="text-center group hover:-translate-y-1 transition-transform duration-300">
          <h3 class="text-3xl md:text-4xl font-medium text-[#E6D2B5] mb-2 group-hover:drop-shadow-[0_0_15px_rgba(230,210,181,0.5)] transition-all">
            +50
          </h3>
          <p class="text-sm md:text-base text-[#F0EAD6]/60 font-normal">حملة معتمدة</p>
        </div>
        <div class="text-center group hover:-translate-y-1 transition-transform duration-300">
          <h3 class="text-3xl md:text-4xl font-medium text-[#E6D2B5] mb-2 group-hover:drop-shadow-[0_0_15px_rgba(230,210,181,0.5)] transition-all">
            24/7
          </h3>
          <p class="text-sm md:text-base text-[#F0EAD6]/60 font-normal">دعم متواصل</p>
        </div>
        <div class="text-center group hover:-translate-y-1 transition-transform duration-300">
          <h3 class="text-3xl md:text-4xl font-medium text-[#E6D2B5] mb-2 group-hover:drop-shadow-[0_0_15px_rgba(230,210,181,0.5)] transition-all">
            100%
          </h3>
          <p class="text-sm md:text-base text-[#F0EAD6]/60 font-normal">خدمة موثوقة</p>
        </div>
        <div class="text-center group hover:-translate-y-1 transition-transform duration-300">
          <h3 class="text-3xl md:text-4xl font-medium text-[#E6D2B5] mb-2 group-hover:drop-shadow-[0_0_15px_rgba(230,210,181,0.5)] transition-all">
            +10k
          </h3>
          <p class="text-sm md:text-base text-[#F0EAD6]/60 font-normal">معتمر وسعيد</p>
        </div>
      </div>
    </section>

    <!-- SERVICES SECTION -->
    <section class="relative z-10 py-24 px-4 bg-black/20 backdrop-blur-sm border-y border-white/5">
      <div class="max-w-6xl mx-auto">
        <div class="text-center mb-16 space-y-4">
          <span class="text-[#D4AF37] font-medium tracking-widest text-sm uppercase">خدماتنا المتميزة</span>
          <h2 class="text-3xl md:text-5xl font-medium text-[#FDFCF5]">رفيقك في كل خطوة</h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
          <!-- Service 1 -->
          <div class="group p-8 rounded-[2rem] bg-white/5 border border-white/10 hover:bg-white/10 hover:border-[#D4AF37]/30 transition-all duration-300 hover:-translate-y-2">
            <div class="h-14 w-14 rounded-2xl bg-[#D4AF37]/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Hotel class="h-7 w-7 text-[#D4AF37]" />
            </div>
            <h3 class="text-2xl font-medium text-[#FDFCF5] mb-3">حجوزات السكن</h3>
            <p class="text-[#F0EAD6]/60 leading-relaxed">خيارات إقامة متنوعة تناسب كافة الرغبات، من الفنادق الفاخرة المطلة على الحرم إلى أماكن الإقامة الاقتصادية المريحة.</p>
          </div>

          <!-- Service 2 -->
          <div class="group p-8 rounded-[2rem] bg-white/5 border border-white/10 hover:bg-white/10 hover:border-[#D4AF37]/30 transition-all duration-300 hover:-translate-y-2">
            <div class="h-14 w-14 rounded-2xl bg-[#D4AF37]/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Bus class="h-7 w-7 text-[#D4AF37]" />
            </div>
            <h3 class="text-2xl font-medium text-[#FDFCF5] mb-3">النقل والمواصلات</h3>
            <p class="text-[#F0EAD6]/60 leading-relaxed">شبكة مواصلات متكاملة وحديثة تضمن تنقلك بين المشاعر المقدسة والفنادق بكل يسر وأمان.</p>
          </div>

          <!-- Service 3 -->
          <div class="group p-8 rounded-[2rem] bg-white/5 border border-white/10 hover:bg-white/10 hover:border-[#D4AF37]/30 transition-all duration-300 hover:-translate-y-2">
            <div class="h-14 w-14 rounded-2xl bg-[#D4AF37]/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <BookOpen class="h-7 w-7 text-[#D4AF37]" />
            </div>
            <h3 class="text-2xl font-medium text-[#FDFCF5] mb-3">الإرشاد والتوجيه</h3>
            <p class="text-[#F0EAD6]/60 leading-relaxed">دعم ديني ولوجستي متواصل من قبل مرشدين متخصصين لضمان أداء المناسك على الوجه الصحيح.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- FEATURES / APP SHOWCASE SECTION -->
    <section class="relative z-10 py-24 px-4 overflow-hidden">
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        
        <div class="space-y-8 order-2 lg:order-1">
          <div class="space-y-4">
             <div class="inline-flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/10 rounded-full border border-[#D4AF37]/20 w-fit">
                <Smartphone class="h-4 w-4 text-[#D4AF37]" />
                <span class="text-xs font-medium text-[#E6D2B5]">تجربة رقمية متكاملة</span>
             </div>
             <h2 class="text-4xl md:text-5xl font-medium text-[#FDFCF5] leading-tight">كل ما تحتاجه في راحة يدك</h2>
             <p class="text-[#F0EAD6]/80 text-lg leading-relaxed">
               تطبيق نسك يوفر لك هوية رقمية معتمدة ومزايا ذكية تجعل رحلتك أكثر سهولة وطمأنينة. تخلص من الأوراق واستمتع برحلة ذكية.
             </p>
          </div>

          <div class="space-y-6">
            <div class="flex items-start gap-4">
              <div class="h-12 w-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                <QrCode class="h-6 w-6 text-[#E6D2B5]" />
              </div>
              <div>
                <h4 class="text-xl font-medium text-[#FDFCF5]">بطاقة المعتمر الذكية</h4>
                <p class="text-[#F0EAD6]/60 text-sm mt-1">هوية رقمية تحتوي على كافة بياناتك وتصاريحك، تغنيك عن الوثائق الورقية.</p>
              </div>
            </div>
             <div class="flex items-start gap-4">
              <div class="h-12 w-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                <Shield class="h-6 w-6 text-[#E6D2B5]" />
              </div>
              <div>
                <h4 class="text-xl font-medium text-[#FDFCF5]">أمان وموثوقية</h4>
                <p class="text-[#F0EAD6]/60 text-sm mt-1">منصة حكومية معتمدة تضمن حقوقك وتوفر لك قنوات تواصل مباشرة مع الجهات المعنية.</p>
              </div>
            </div>
          </div>
          
          <div class="pt-4">
            <Button 
              @click="navigateTo({ name: 'register' })"
              class="h-12 px-8 rounded-xl bg-[#E6D2B5] text-[#3E2723] font-medium hover:bg-[#FFFDD0] transition-colors"
            >
              افتح حسابك الآن
            </Button>
          </div>
        </div>

        <div class="relative order-1 lg:order-2 flex justify-center lg:justify-end group">
           <!-- Placeholder for App/Card Visual -->
           <div class="relative w-80 md:w-96 aspect-[9/16] bg-gradient-to-b from-[#2C241B] to-[#1A1613] rounded-[3rem] border-8 border-[#3E2723] shadow-2xl overflow-hidden flex flex-col items-center pt-10 transform transition-transform duration-700 hover:scale-105 hover:rotate-2">
              <div class="absolute top-0 left-0 w-full h-full bg-[url('@/assets/pattern.png')] opacity-5"></div>
              
              <!-- Mock App Screen -->
              <div class="w-full px-6 space-y-6 relative z-10">
                <div class="flex justify-between items-center text-white/50">
                  <span class="text-xs">9:41</span>
                  <div class="flex gap-1 h-3">
                     <div class="w-4 bg-white/50 rounded-sm"></div>
                     <div class="w-4 bg-white/50 rounded-sm"></div>
                  </div>
                </div>
                
                <div class="space-y-1 text-center mt-8">
                  <div class="h-20 w-20 bg-[#D4AF37]/20 rounded-full mx-auto flex items-center justify-center mb-4 border border-[#D4AF37]/40 ring-4 ring-[#D4AF37]/10">
                    <QrCode class="h-10 w-10 text-[#D4AF37]" />
                  </div>
                  <h3 class="text-white font-medium text-lg">محمد عبدالله</h3>
                  <p class="text-[#E6D2B5] text-xs">معتمر - رقم 104859</p>
                </div>

                <div class="space-y-3 pt-6">
                  <div class="h-12 bg-white/5 rounded-xl flex items-center px-4 gap-3 border border-white/5">
                    <div class="w-2 h-2 rounded-full bg-green-500"></div>
                    <div class="h-2 w-24 bg-white/20 rounded-full"></div>
                  </div>
                  <div class="h-12 bg-white/5 rounded-xl flex items-center px-4 gap-3 border border-white/5">
                    <div class="w-2 h-2 rounded-full bg-blue-500"></div>
                     <div class="h-2 w-32 bg-white/20 rounded-full"></div>
                  </div>
                </div>
              </div>

              <!-- Reflection -->
              <div class="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent pointer-events-none"></div>
           </div>
           
           <!-- Decorative Behind Blur -->
           <div class="absolute -inset-10 bg-[#D4AF37]/20 blur-[80px] -z-10 rounded-full pointer-events-none"></div>
        </div>

      </div>
    </section>

    <!-- FOOTER -->
    <footer class="relative z-10 bg-[#1A1613] border-t border-white/5 pt-16 pb-8 px-4">
      <div class="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
        
        <div class="col-span-1 md:col-span-2 space-y-6">
          <div class="flex items-center gap-3">
             <span class="text-xl font-medium text-[#FDFCF5]">نسك</span>
          </div>
          <p class="text-[#F0EAD6]/50 text-sm leading-relaxed max-w-sm">
            بوابتك الروحية والرقمية لرحلة العمر. نسعى لخدمة ضيوف الرحمن وتسهيل كافة إجراءات الحج والعمرة بأعلى معايير الجودة والأمان.
          </p>
        </div>

        <div class="space-y-4">
          <h4 class="text-[#E6D2B5] font-medium">روابط سريعة</h4>
          <ul class="space-y-2 text-sm text-[#F0EAD6]/60">
            <li><a href="#" class="hover:text-[#D4AF37] transition-colors">عن نسك</a></li>
            <li><a href="#" class="hover:text-[#D4AF37] transition-colors">الباقات والخدمات</a></li>
            <li><a href="#" class="hover:text-[#D4AF37] transition-colors">الأسئلة الشائعة</a></li>
            <li><a href="#" class="hover:text-[#D4AF37] transition-colors">تواصل معنا</a></li>
          </ul>
        </div>

        <div class="space-y-4">
          <h4 class="text-[#E6D2B5] font-medium">الدعم والمساعدة</h4>
          <ul class="space-y-2 text-sm text-[#F0EAD6]/60">
            <li><a href="#" class="hover:text-[#D4AF37] transition-colors">سياسة الخصوصية</a></li>
            <li><a href="#" class="hover:text-[#D4AF37] transition-colors">الشروط والأحكام</a></li>
            <li><a href="#" class="hover:text-[#D4AF37] transition-colors">مركز المساعدة</a></li>
          </ul>
        </div>

      </div>

      <div class="max-w-7xl mx-auto pt-8 border-t border-white/5 text-center text-xs text-[#F0EAD6]/30">
        <p>&copy; 2026 منصة نسك. جميع الحقوق محفوظة.</p>
      </div>
    </footer>

  </div>
</template>

<style scoped>
/* Ensure gradients animation is smooth */
</style>
