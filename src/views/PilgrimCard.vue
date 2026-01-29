<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import api from '@/lib/axios'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { 
  Download, 
  User, 
  MapPin, 
  Plane, 
  Home, 
  ChevronRight,
  ShieldCheck,
  Calendar,
  Phone,
  Info,
  AlertCircle,
  FileText,
  Edit3
} from 'lucide-vue-next'
// html2pdf.js is used for exporting
import html2pdf from 'html2pdf.js'

const authStore = useAuthStore()

const cardData = ref(null)
const isLoading = ref(true)
const route = useRoute()
const router = useRouter()

const errorStatus = ref(null)

const fetchCardData = async () => {
    try {
        isLoading.value = true
        errorStatus.value = null
        
        const pilgrimId = route.query.id
        console.log(`Fetching card data for ID: ${pilgrimId || 'Current User'}...`);
        
        // Use params object for cleaner query string handling
        // Axios baseURL is /api, so this becomes /api/pilgrim-card
        const response = await api.get('/pilgrim-card', {
            params: { id: pilgrimId }
        })
        console.log('Card API Response:', response.data);
        
        const raw = response.data.data || response.data;
        const card = raw.card || raw;

        // Strict Mapping as per User Request
        const mappedData = {
            pilgrim: {
                full_name: card.full_name,
                passport_number: card.passport_number,
                nationality: card.nationality
            },
            group: {
                name: card.group?.group_code // Group Code displayed as Group Name
            },
            trip: {
                id: card.group?.trip_name || card.trip?.trip_name || card.trip_name || card.trip?.id || 'غير محدد', // Prioritize Trip Name as ID
                arrival_date: card.trip?.arrival_date || card.arrival_date || 'غير محدد',
                port: card.trip?.port || card.port || 'غير محدد'
            },
            housing: card.housing ? {
                hotel_name: card.housing.hotel_name,
                room_number: card.housing.room_number,
                floor: card.housing.floor
            } : null,
            supervisor: {
                name: card.group?.supervisor, // Supervisor Name from group object
                phone: card.supervisor_phone || card.group?.supervisor_phone || card.supervisor?.phone // Map specifically requested field
            },
            qr_code_content: card.qr_code_content
        };

        // Strict Validation: If we have a name or passport, we show the card.
        if (mappedData.pilgrim.full_name || mappedData.pilgrim.passport_number) {
            cardData.value = mappedData;
            errorStatus.value = null;
        } else {
            console.warn('API Response lacked core pilgrim identity fields.');
            throw new Error('Incomplete API Data');
        }

    } catch (e) {
        console.error('API Fetch failed:', e);
        errorStatus.value = e.response?.status || 500;
        cardData.value = null;
    } finally {
        setTimeout(() => { isLoading.value = false }, 300)
    }
}

const handleRetry = () => {
    fetchCardData();
}

// Logic to show WHAT is missing, used ONLY when errorStatus is 404
const missingRequirements = computed(() => {
    const user = authStore.user || {}
    const missing = []
    // This is now purely advisory for the error screen
    if (!user.passport_number) missing.push('رقم جواز السفر')
    return missing
})

const exportToPDF = () => {
    const element = document.getElementById('pilgrim-card-capture')
    if (!element) return

    const opt = {
        margin: 0,
        filename: `Nusuk-Card-${cardData.value?.pilgrim?.full_name || 'Pilgrim'}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 3, useCORS: true, letterRendering: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }
    
    html2pdf().from(element).set(opt).save()
}

onMounted(() => {
    fetchCardData()
})
</script>

<template>
    <div class="min-h-screen bg-[#FDFCF5] p-4 md:p-8 flex flex-col items-center font-sans" dir="rtl">
        <!-- Loader -->
        <div v-if="isLoading" class="flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <div class="w-12 h-12 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin"></div>
            <p class="text-[#8D6E63] font-black text-lg animate-pulse">جاري تجهيز بطاقتك الرقمية...</p>
        </div>

        <template v-else-if="cardData">
            <!-- Header Actions -->
            <div class="w-full max-w-md flex justify-between items-center mb-8">
                <Button variant="ghost" @click="router.back()" class="text-[#8D6E63] font-black hover:bg-[#3E2723]/5 rounded-xl">
                    <ChevronRight class="h-5 w-5 ml-1" />
                    عودة
                </Button>
                <Button @click="exportToPDF" class="bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-xl font-black gap-2 shadow-xl px-6 py-6 group transition-all">
                    <Download class="h-5 w-5 group-hover:scale-110 transition-transform" />
                    حفظ كـ PDF
                </Button>
            </div>

            <!-- CARD VISUAL -->
            <div id="pilgrim-card-capture" class="w-full max-w-md bg-white rounded-[3rem] shadow-[0_35px_60px_-15px_rgba(62,39,35,0.2)] overflow-hidden border border-[#E6D2B5]/40 relative">
                
                <!-- Top Brand Header -->
                <div class="bg-[#3E2723] pt-10 pb-12 px-8 text-center relative">
                    <!-- Decorative Patterns -->
                    <div class="absolute top-0 right-0 w-48 h-48 bg-[#D4AF37]/10 rounded-full blur-3xl -mr-24 -mt-12"></div>
                    <div class="absolute bottom-0 left-0 w-40 h-40 bg-[#D4AF37]/5 rounded-full blur-2xl -ml-20 -mb-10"></div>
                    
                    <div class="relative z-10 space-y-2">
                        <div class="inline-flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/20 rounded-full border border-[#D4AF37]/30 mb-4">
                            <ShieldCheck class="h-4 w-4 text-[#D4AF37]" />
                            <span class="text-[10px] font-black text-[#D4AF37] tracking-widest uppercase">Nusuk Verified Identity</span>
                        </div>
                        <h1 class="text-3xl font-black text-[#E6D2B5] tracking-tight">بطاقة المعتمر الذكية</h1>
                        <p class="text-[#C3A988] text-sm font-bold opacity-80 uppercase tracking-widest">Digital Pilgrim ID Card</p>
                    </div>
                </div>

                <!-- Card Body -->
                <div class="px-8 pb-10 -mt-6 relative z-20">
                    <div class="bg-white rounded-[2rem] p-8 shadow-sm space-y-8 border border-[#E6D2B5]/20">
                        
                        <!-- Section 1: Personal Info & QR -->
                        <div class="flex items-start gap-6">
                            <div class="flex-grow space-y-6">
                                <div class="space-y-1">
                                    <span class="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest flex items-center gap-1">
                                        <User class="h-3 w-3" />
                                        الاسم الكامل
                                    </span>
                                    <p class="text-2xl font-black text-[#3E2723] leading-tight">{{ cardData.pilgrim?.full_name }}</p>
                                </div>
                                
                                <div class="grid grid-cols-2 gap-6">
                                    <div class="space-y-1">
                                        <span class="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest">رقم الجواز</span>
                                        <p class="text-base font-black text-[#3E2723] font-mono">{{ cardData.pilgrim?.passport_number }}</p>
                                    </div>
                                    <div class="space-y-1">
                                        <span class="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest">الجنسية</span>
                                        <p class="text-base font-black text-[#3E2723]">{{ cardData.pilgrim?.nationality }}</p>
                                    </div>
                                </div>
                            </div>

                            <!-- QR Code Container -->
                            <div class="flex-shrink-0 flex flex-col items-center gap-3">
                                <div class="bg-white p-2 rounded-2xl border-2 border-[#E6D2B5]/40 shadow-inner group hover:border-[#D4AF37] transition-colors">
                                    <img 
                                        :src="`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${cardData.qr_code_content}`" 
                                        alt="QR Identity"
                                        class="w-[110px] h-[110px] rounded-lg"
                                    />
                                </div>
                            </div>
                        </div>

                        <Separator class="bg-[#E6D2B5]/30" />

                        <!-- Section 2: Trip Details -->
                        <div class="space-y-4">
                            <div class="flex items-center gap-2">
                                <div class="w-8 h-8 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center text-[#D4AF37]">
                                    <Plane class="h-4 w-4" />
                                </div>
                                <h3 class="text-lg font-black text-[#3E2723]">تفاصيل الرحلة</h3>
                            </div>
                            
                            <div class="grid grid-cols-2 gap-4 bg-[#FDFCF5] rounded-[1.5rem] p-5 border border-[#E6D2B5]/40">
                                <div class="space-y-4">
                                    <div>
                                        <h4 class="text-[10px] font-black text-[#8D6E63] mb-1">المجموعة التحاقية</h4>
                                        <p class="text-xs font-black text-[#3E2723]">{{ cardData.group?.name }}</p>
                                    </div>
                                    <div>
                                        <h4 class="text-[10px] font-black text-[#8D6E63] mb-1">رقم الرحلة</h4>
                                        <p class="text-xs font-black text-[#3E2723]">{{ cardData.trip?.id }}</p>
                                    </div>
                                </div>
                                <div class="space-y-4 border-r border-[#E6D2B5]/40 pr-4">
                                    <div>
                                        <h4 class="text-[10px] font-black text-[#8D6E63] mb-1">تاريخ الوصول</h4>
                                        <p class="text-xs font-black text-[#3E2723]">{{ cardData.trip?.arrival_date }}</p>
                                    </div>
                                    <div>
                                        <h4 class="text-[10px] font-black text-[#8D6E63] mb-1">المنفذ</h4>
                                        <p class="text-xs font-black text-[#3E2723]">{{ cardData.trip?.port }}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Section 3: Housing Info (Conditional) -->
                        <div v-if="cardData.housing" class="space-y-4 animate-in slide-in-from-top-4 duration-500">
                            <div class="flex items-center gap-2">
                                <div class="w-8 h-8 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center text-[#D4AF37]">
                                    <Home class="h-4 w-4" />
                                </div>
                                <h3 class="text-lg font-black text-[#3E2723]">معلومات السكن</h3>
                            </div>
                            
                            <div class="bg-gradient-to-br from-[#FDFCF5] to-white rounded-[1.5rem] p-6 border border-[#E6D2B5]/60 space-y-5">
                                <div class="flex items-center gap-3">
                                    <MapPin class="h-4 w-4 text-[#D4AF37]" />
                                    <p class="text-sm font-black text-[#3E2723]">{{ cardData.housing.hotel_name }}</p>
                                </div>
                                <div class="grid grid-cols-2 gap-6 bg-white rounded-xl p-4 border border-[#E6D2B5]/20">
                                    <div class="text-center space-y-1">
                                        <h4 class="text-[9px] font-black text-[#C3A988] uppercase tracking-tighter">رقم الغرفة</h4>
                                        <p class="text-3xl font-black text-[#D4AF37]">{{ cardData.housing.room_number }}</p>
                                    </div>
                                    <div class="text-center space-y-1 border-r border-[#E6D2B5]/40 pr-6">
                                        <h4 class="text-[9px] font-black text-[#C3A988] uppercase tracking-tighter">الدور</h4>
                                        <p class="text-xl font-black text-[#3E2723]">{{ cardData.housing.floor }}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Footer / Contact Info -->
                        <div class="pt-4 space-y-4 text-center">
                            <div class="flex items-center justify-center gap-2 text-[#C3A988] opacity-80 mb-2">
                                <Info class="h-3 w-3" />
                                <span class="text-[10px] font-bold">في حال الطوارئ، يرجى التواصل مع المشرف</span>
                            </div>
                            <div class="flex flex-col items-center justify-center gap-1 bg-[#3E2723]/5 rounded-2xl p-4 border border-[#3E2723]/10">
                                <p class="text-xs font-black text-[#8D6E63] mb-1">مشرف المجموعة: {{ cardData.supervisor?.name }}</p>
                                <div class="flex items-center gap-2">
                                    <Phone class="h-5 w-5 text-[#3E2723]" />
                                    <p class="text-2xl font-black text-[#3E2723] font-mono tracking-wider dir-ltr">{{ cardData.supervisor?.phone }}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Bottom Decorative Bar -->
                <div class="h-1.5 w-full bg-gradient-to-r from-[#3E2723] via-[#D4AF37] to-[#3E2723]"></div>
            </div>

            <!-- Hint -->
            <p class="mt-6 text-[10px] font-bold text-[#8D6E63] opacity-60 text-center px-4">
                * ملاحظة: هذه البطاقة تعتبر هوية رقمية معتمدة داخل رحلات نسك. يرجى إبرازها عند الطلب من قبل المنظمين.
            </p>
        </template>

        <!-- No Data State / Error States -->
        <div v-else class="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center max-w-sm px-6">
            <div class="w-24 h-24 bg-[#E6D2B5]/20 rounded-[2rem] flex items-center justify-center border border-[#E6D2B5]/40 mb-2 rotate-3 animate-in fade-in zoom-in duration-700">
                <Info v-if="errorStatus === 404" class="h-10 w-10 text-[#D4AF37]" />
                <ShieldCheck v-else class="h-10 w-10 text-[#E6D2B5]" />
            </div>
            
            <div class="space-y-4">
                <template v-if="errorStatus === 404">
                    <h3 class="text-2xl font-black text-[#3E2723]">الملف الشخصي غير مكتمل</h3>
                    <p class="text-[#8D6E63] font-bold text-sm leading-relaxed mb-4">
                        لم نتمكن من العثور على بيانات البطاقة الذكية الخاصة بك. يرجى توفير المعلومات التالية في ملفك الشخصي:
                    </p>
                    
                    <div class="space-y-2 mb-6">
                        <div v-for="req in missingRequirements" :key="req" class="flex items-center gap-3 bg-[#D4AF37]/5 p-3 rounded-xl border border-[#D4AF37]/20 text-[#3E2723] text-xs font-bold animate-in slide-in-from-right-2 duration-300">
                            <AlertCircle class="h-4 w-4 text-[#D4AF37]" />
                            {{ req }}
                        </div>
                        <div v-if="missingRequirements.length === 0" class="flex items-center gap-3 bg-[#3E2723]/5 p-3 rounded-xl border border-[#3E2723]/10 text-[#3E2723] text-xs font-bold">
                            <FileText class="h-4 w-4 text-[#8D6E63]" />
                            بيانات أساسية مفقودة
                        </div>
                    </div>

                    <div class="flex flex-col gap-3 pt-4">
                        <Button @click="router.push('/profile?edit=true')" class="bg-[#D4AF37] hover:bg-[#B8962D] text-white font-black h-14 rounded-2xl shadow-lg group transition-all">
                            <Edit3 class="ml-2 h-5 w-5 group-hover:rotate-12 transition-transform" />
                            استكمال ملفي الشخصي الآن
                        </Button>
                        <Button variant="ghost" @click="router.push({ name: 'dashboard' })" class="text-[#8D6E63] font-black h-12">
                            العودة للرئيسية
                        </Button>
                    </div>
                </template>
                
                <template v-else>
                    <h3 class="text-2xl font-black text-[#3E2723]">لا توجد بيانات متاحة</h3>
                    <p class="text-[#8D6E63] font-bold text-sm leading-relaxed">
                        عذراً، حدث خطأ فني أثناء محاولة استرجاع بياناتك. يرجى المحاولة مرة أخرى لاحقاً أو التواصل مع الدعم الفني.
                    </p>
                    <div class="flex flex-col gap-3 pt-4">
                        <Button @click="handleRetry" class="bg-[#3E2723] text-[#E6D2B5] font-black h-14 rounded-2xl shadow-lg w-full">
                            محاولة مرة أخرى
                        </Button>
                        <Button variant="ghost" @click="router.push({ name: 'dashboard' })" class="text-[#8D6E63] font-black h-12">
                            العودة للرئيسية
                        </Button>
                    </div>
                </template>
            </div>
        </div>
    </div>
</template>

<style scoped>
#pilgrim-card-capture {
    -webkit-print-color-adjust: exact;
}

@media print {
    body {
        background: white;
    }
    #pilgrim-card-capture {
        box-shadow: none;
        border: none;
    }
}
</style>
