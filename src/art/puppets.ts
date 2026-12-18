import type { WorldName } from '../types'
import { Paper, teal, cream, gold, red, ink } from './paper'

// The cast share paper-pin shoulders and hands, with a different face for each set.
export function neighbour(p:Paper,world:WorldName) {
  const tea = world==='Gali', roof = world==='Chhat'
  const cloth = tea ? teal : roof ? '#bf375c' : '#f8b53a'
  const skin = tea ? '#cc734a' : roof ? '#e99559' : '#c66c42'
  const hair='#352335'
  p.at(0,2,()=>{
    p.path('M101 107 L108 75 L122 73 L130 116 Q128 132 104 129Z',skin,ink,3)
    p.path('M106 77 Q84 49 95 48 L104 55 Q97 30 105 34 L113 47 Q112 24 119 31 L122 50 Q131 32 133 47 L126 73 L118 82Z',skin,ink,2.8)
    p.line('M110 53 Q121 58 113 66 M114 48 L116 52','#a45039',2.2)
    p.line('M107 83 L124 79',ink,7)
    p.line('M107 83 L124 79',gold,4)
    p.path('M13 140 Q8 98 49 95 L82 91 Q100 83 117 129 L102 136 L96 129 L97 147 L27 149 L28 137Z',cloth,ink,3)
    p.path('M50 80 L74 79 L74 105 Q62 122 49 105Z',skin,ink,3)
    p.oval(26,113,7,7,'#af532d',ink,2)
    p.oval(25,111,4,4,gold)
    p.path('M14 119 Q9 140 14 145 Q30 156 50 140 L44 125 L27 128 L29 119Z',skin,ink,3)
    p.line('M34 126 L37 143',gold,4)
    if (tea) {
      p.path('M41 100 L50 99 L64 145 H44 L34 122Z',cream,ink,2.5)
      p.line('M41 129 H57 M43 136 H59',red,3)
      p.line('M66 118 V140',cream,2.4)
      p.path('M37 121 H64 L60 140 H42Z',gold,ink,2.6)
      p.oval(50,120,14,4,'#8c3d24',ink,2.6)
    } else if (roof) {
      p.path('M77 88 Q74 108 35 134 L43 149 L98 148 Q109 114 84 91Z','#eb545e',ink,2.4)
      p.line('M85 94 Q74 121 43 139 M93 111 Q79 135 59 146',gold,4)
      p.line('M48 101 Q34 111 71 123',gold,3)
    } else {
      p.path('M38 95 L43 97 L49 116 H78 L81 95 L86 94 L91 147 H42Z',teal,ink,2)
      p.line('M50 128 Q65 134 81 128',cream,3)
      p.oval(52,110,4,4,cream,ink,1.5)
    }
  })
  p.at(-2,2,()=>{
    p.oval(59,57,46,43,hair)
    if (!tea) {
      p.oval(25,34,20,21,hair)
      for(let i=0;i<5;i++) p.at(26,34,()=>{
        p.oval(0,-18,6,7,cream,ink,1)
      },.4*i)
    }
    for(const x of [20,96]) {
      p.oval(x,68,10,13,skin,ink,3)
      if(!tea) p.oval(x,82,6,7,gold,ink,2)
    }
    p.path('M23 53 C20 16 94 11 96 53 L97 70 C98 107 25 115 23 70Z',skin,ink,3)
    if(tea) {
      p.path('M21 63 Q3 23 34 20 Q61 5 98 28 Q111 48 96 62 L85 35 Q49 50 30 39Z',hair)
      p.path('M14 31 L20 10 Q61 -2 96 12 L102 31 Q51 24 14 31Z',cream,ink,2.8)
      p.line('M22 23 Q64 15 98 23',red,4)
    } else {
      p.path('M20 66 C11 1 104 -9 99 59 Q83 54 73 30 Q50 56 25 47Z',hair)
      p.line('M29 41 Q51 38 59 24 M89 42 L82 31','#825755',3)
      p.oval(61,49,4,4,'#a81c31')
    }
    p.oval(31,73,8,5,'#bd493c88')
    p.oval(88,73,8,5,'#bd493c88')
    p.line('M35 54 Q41 49 47 54 M73 54 Q81 49 87 55',ink,3)
    p.line('M37 65 Q42 57 47 65 M73 65 Q78 57 83 65',ink,3.5)
    if(roof) {
      p.oval(42,65,14,13,'#fffbd430',ink,3)
      p.oval(79,65,14,13,'#fffbd430',ink,3)
      p.line('M56 64 H65 M29 62 L21 60 M92 62 L99 60',ink,3)
    }
    p.path('M46 80 Q60 84 74 79 Q64 100 51 88Z',ink,ink,2)
    p.line('M54 84 H67',cream,2.8)
    if(tea) p.path('M60 72 Q52 68 43 75 Q34 82 31 75 Q35 93 60 79 Q90 92 91 74 Q84 80 78 75 Q68 68 60 72Z',hair,ink,2)
    p.path('M60 61 Q69 73 58 74','#e28a57','#893f34',2.4)
    if(!tea) p.oval(65,73,2.5,2.5,gold)
  },-.025)
}
