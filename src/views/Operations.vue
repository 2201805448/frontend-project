<script setup>
import { ref } from 'vue'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ClipboardList, CheckCircle2, Clock, MapPin, ChevronLeft } from 'lucide-vue-next'

const tasks = ref([
  { id: 1, title: 'استقبال الحافلة رقم 402', location: 'مطار الملك عبدالعزيز', time: '10:30 ص', status: 'COMPLETED' },
  { id: 2, title: 'توزيع تصاريح الروضة الشريفة', location: 'فندق إيلاف كنده', time: '02:00 م', status: 'IN_PROGRESS' },
  { id: 3, title: 'التأكد من جاهزية مخيمات منى', location: 'المشاعر المقدسة', time: '04:30 م', status: 'PENDING' },
])
</script>

<template>
  <div class="p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
    <div class="space-y-1">
      <h1 class="text-4xl font-black text-[#3E2723] tracking-tight">العمليات اليومية</h1>
      <p class="text-[#8D6E63] font-bold text-sm flex items-center gap-2">
          <ClipboardList class="h-4 w-4 text-[#D4AF37]" />
          إدارة المهام الميدانية والتشغيلية
      </p>
    </div>

    <div class="space-y-6">
       <Card v-for="task in tasks" :key="task.id" class="group bg-white/40 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[2rem] shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden">
          <div class="absolute right-0 top-0 bottom-0 w-2 transition-all duration-500" 
               :class="task.status === 'COMPLETED' ? 'bg-green-500 group-hover:w-4' : (task.status === 'IN_PROGRESS' ? 'bg-[#D4AF37] group-hover:w-4' : 'bg-[#E6D2B5] group-hover:w-4')">
          </div>
          <CardContent class="p-8 flex items-center justify-between gap-6">
             <div class="flex items-center gap-6">
                <div class="h-16 w-16 rounded-3xl flex items-center justify-center transition-all bg-white shadow-inner"
                     :class="task.status === 'COMPLETED' ? 'text-green-500' : (task.status === 'IN_PROGRESS' ? 'text-[#D4AF37]' : 'text-[#8D6E63]')">
                    <CheckCircle2 v-if="task.status === 'COMPLETED'" class="h-8 w-8" />
                    <Clock v-else class="h-8 w-8" />
                </div>
                <div class="space-y-1">
                   <h3 class="text-xl font-black text-[#3E2723]">{{ task.title }}</h3>
                   <div class="flex items-center gap-4 text-xs font-bold text-[#8D6E63]">
                      <span class="flex items-center gap-1"><MapPin class="h-3 w-3 text-[#D4AF37]" /> {{ task.location }}</span>
                      <span class="flex items-center gap-1"><Clock class="h-3 w-3 text-[#D4AF37]" /> {{ task.time }}</span>
                   </div>
                </div>
             </div>

             <div class="flex items-center gap-4">
                <Badge :variant="task.status === 'COMPLETED' ? 'success' : (task.status === 'IN_PROGRESS' ? 'default' : 'secondary')" class="h-10 px-6 rounded-xl">
                   {{ task.status === 'COMPLETED' ? 'مكتملة' : (task.status === 'IN_PROGRESS' ? 'قيد التنفيذ' : 'بالانتظار') }}
                </Badge>
                <Button variant="ghost" size="icon" class="h-12 w-12 rounded-2xl hover:bg-[#E6D2B5]/20 group-hover:translate-x-[-5px] transition-all">
                   <ChevronLeft class="h-6 w-6 text-[#3E2723]" />
                </Button>
             </div>
          </CardContent>
       </Card>
    </div>
  </div>
</template>
