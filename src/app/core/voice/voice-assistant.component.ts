import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { filter, firstValueFrom, Subscription } from 'rxjs';
import { ApiService } from '../api/api.service';
import { user } from '../../features/market/auth';
import { Job, findType, today } from '../../features/market/store';

type Lang = 'en-IN' | 'te-IN' | 'hi-IN';
type Flow = 'intent' | 'post' | 'find' | 'review';
type Step = 'intent' | 'post-title' | 'post-details' | 'post-mode' | 'post-area' | 'post-price-mode' | 'post-proposal' | 'post-amount' | 'post-budget-range' | 'post-date' | 'post-extra' | 'post-phone' | 'post-consent' | 'find-type' | 'find-skills' | 'find-mode' | 'find-area' | 'find-payment' | 'find-schedule' | 'find-availability' | 'review';
type ChatLine = { from: 'assistant' | 'user'; text: string; at: number };
type Draft = Partial<Job> & { workMode?: string; priceMode?: string; minBudget?: number; maxBudget?: number; extra?: string; consent?: boolean; skills?: string; schedule?: string; availability?: string; locationText?: string; latitude?: number; longitude?: number };

const COPY = {
  'en-IN': {
    welcome:'Welcome to AllInOne. Would you like to post work or find work?', post:'Post Work', find:'Find Work', assistant:'AllInOne Assistant', you:'You', language:'Conversation language', start:'Start conversation', listen:'Speak answer', listening:'Listening…', repeat:'Repeat question', testVoice:'Test voice', useLocation:'Use current location', locationDenied:'Location permission was denied. Please enter a location manually.', locationUnavailable:'This device could not determine your location. Please enter a location manually.', locationReady:'Your current location was captured.', reviewNormal:'Review in Normal Mode', searchFailed:'I could not search active listings right now. Please try again later.', send:'Send', typeAnswer:'Type your answer here', switch:'Switch to Normal Mode', exit:'Exit voice mode', stop:'Stop speaking', review:'Review Session', reviewHelp:'Please review all details. Nothing will be submitted until you confirm.', confirm:'Confirm and Submit', edit:'Edit details', back:'Back to conversation', cancel:'Cancel session', loginRequired:'Please log in or register before continuing. Your voice session will resume after login.', login:'Log in', register:'Register', normal:'Continue with Normal Mode', ready:'Ready', speaking:'Assistant is speaking…', waiting:'Waiting for your answer…', processing:'Processing your answer…', unsupported:'Speech recognition is unavailable in this browser. You can continue by typing.', noVoice:'No suitable voice is installed for this language. Text conversation is available; install a Telugu or Hindi system voice for spoken responses.', micDenied:'Microphone permission was denied. Allow microphone access or type your answer.', noSpeech:'I could not hear a clear answer. Please try again or type it.', error:'Something went wrong. Please try again or continue by typing.', submitted:'Your work has been posted successfully.', noResults:'No matching open listings were found in the available AllInOne demo data. You can change your search.', results:'Matching opportunities found:', workTitle:'Work title', details:'Description', workMode:'Work mode', area:'Location', priceMode:'Pricing method', amount:'Fixed price', budget:'Budget range', date:'Needed by', extra:'Additional requirements', phone:'Contact mobile', skills:'Skills and experience', payment:'Expected payment', schedule:'Work preference', availability:'Available from', online:'Online', offline:'Offline', hybrid:'Hybrid', fixed:'Fixed price', proposal:'Worker proposal', range:'Budget range', fullTime:'Full-time', partTime:'Part-time', temporary:'Temporary', project:'Project-based', anyArea:'Any location', noDetails:'No additional requirements', yes:'Yes', no:'No', cancelConfirm:'Do you want to discard this session? Choose keep draft to preserve your answers.', keep:'Keep draft', discard:'Discard', searchResults:'I will search the available AllInOne listings now.'
  },
  'te-IN': {
    welcome:'AllInOne కి స్వాగతం. మీరు పని ఇవ్వాలనుకుంటున్నారా లేదా పని వెతకాలనుకుంటున్నారా?', post:'పని ఇవ్వాలి', find:'పని వెతకాలి', assistant:'AllInOne సహాయకుడు', you:'మీరు', language:'సంభాషణ భాష', start:'సంభాషణ ప్రారంభించండి', listen:'సమాధానం చెప్పండి', listening:'వింటున్నాను…', repeat:'ప్రశ్న మళ్లీ చెప్పండి', testVoice:'వాయిస్ పరీక్షించండి', useLocation:'ప్రస్తుత ప్రాంతం వాడండి', locationDenied:'ప్రాంతం అనుమతి నిరాకరించబడింది. దయచేసి ప్రాంతాన్ని టైప్ చేయండి.', locationUnavailable:'మీ ప్రస్తుత ప్రాంతాన్ని గుర్తించలేకపోయాము. దయచేసి ప్రాంతాన్ని టైప్ చేయండి.', locationReady:'మీ ప్రస్తుత ప్రాంతం సేకరించబడింది.', reviewNormal:'సాధారణ మోడ్‌లో పరిశీలించండి', searchFailed:'ఇప్పుడు అందుబాటులో ఉన్న పనులను వెతకలేకపోయాను. తర్వాత మళ్లీ ప్రయత్నించండి.', send:'పంపండి', typeAnswer:'మీ సమాధానాన్ని ఇక్కడ టైప్ చేయండి', switch:'సాధారణ మోడ్‌కు మారండి', exit:'వాయిస్ మోడ్ నుంచి నిష్క్రమించండి', stop:'మాట్లాడటం ఆపండి', review:'సెషన్ వివరాలను పరిశీలించండి', reviewHelp:'అన్ని వివరాలను పరిశీలించండి. మీరు నిర్ధారించే వరకు ఏదీ సమర్పించబడదు.', confirm:'నిర్ధారించి సమర్పించండి', edit:'వివరాలను సవరించండి', back:'సంభాషణకు తిరిగి వెళ్లండి', cancel:'సెషన్ రద్దు చేయండి', loginRequired:'కొనసాగించడానికి ముందుగా లాగిన్ అవ్వండి లేదా నమోదు చేసుకోండి. లాగిన్ అయిన తర్వాత మీ వాయిస్ సెషన్ కొనసాగుతుంది.', login:'లాగిన్', register:'నమోదు', normal:'సాధారణ మోడ్‌లో కొనసాగండి', ready:'సిద్ధంగా ఉంది', speaking:'సహాయకుడు మాట్లాడుతున్నారు…', waiting:'మీ సమాధానం కోసం వేచి ఉంది…', processing:'మీ సమాధానాన్ని పరిశీలిస్తున్నాను…', unsupported:'ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు అందుబాటులో లేదు. మీరు టైప్ చేసి కొనసాగించవచ్చు.', noVoice:'ఈ భాషకు సరిపోయే వాయిస్ మీ పరికరంలో లేదు. టెక్స్ట్ ద్వారా కొనసాగించండి లేదా తెలుగు సిస్టమ్ వాయిస్‌ను ఇన్‌స్టాల్ చేయండి.', micDenied:'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. అనుమతి ఇవ్వండి లేదా సమాధానాన్ని టైప్ చేయండి.', noSpeech:'మీ సమాధానం స్పష్టంగా వినిపించలేదు. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.', error:'ఏదో సమస్య వచ్చింది. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేసి కొనసాగించండి.', submitted:'మీ పని విజయవంతంగా పోస్ట్ చేయబడింది.', noResults:'AllInOne డెమో డేటాలో సరిపోలే పనులు లేవు. మీ శోధనను మార్చవచ్చు.', results:'సరిపోలిన పనులు:', workTitle:'పని పేరు', details:'వివరణ', workMode:'పని విధానం', area:'ప్రాంతం', priceMode:'ధర విధానం', amount:'నిర్దిష్ట ధర', budget:'బడ్జెట్ పరిధి', date:'ఎప్పటికి కావాలి', extra:'అదనపు అవసరాలు', phone:'సంప్రదింపు మొబైల్', skills:'నైపుణ్యాలు మరియు అనుభవం', payment:'ఆశించిన చెల్లింపు', schedule:'పని సమయం', availability:'ఎప్పటి నుంచి అందుబాటులో ఉంటారు', online:'ఆన్‌లైన్', offline:'ప్రత్యక్షంగా', hybrid:'రెండూ', fixed:'నిర్దిష్ట ధర', proposal:'పని చేసే వ్యక్తి ధర సూచించాలి', range:'బడ్జెట్ పరిధి', fullTime:'పూర్తి సమయం', partTime:'పార్ట్ టైమ్', temporary:'తాత్కాలికం', project:'ప్రాజెక్ట్ ఆధారితం', anyArea:'ఏ ప్రాంతమైనా', noDetails:'అదనపు వివరాలు లేవు', yes:'అవును', no:'కాదు', cancelConfirm:'ఈ సెషన్‌ను రద్దు చేయాలా? మీ సమాధానాలను ఉంచుకోవడానికి డ్రాఫ్ట్‌ను ఉంచండి.', keep:'డ్రాఫ్ట్ ఉంచండి', discard:'తొలగించండి', searchResults:'ఇప్పుడు అందుబాటులో ఉన్న AllInOne పనులను వెతుకుతున్నాను.'
  },
  'hi-IN': {
    welcome:'AllInOne में आपका स्वागत है। क्या आप काम पोस्ट करना चाहते हैं या काम ढूंढना चाहते हैं?', post:'काम पोस्ट करें', find:'काम ढूंढें', assistant:'AllInOne सहायक', you:'आप', language:'बातचीत की भाषा', start:'बातचीत शुरू करें', listen:'जवाब बोलें', listening:'सुन रहा है…', repeat:'सवाल दोहराएं', testVoice:'आवाज जांचें', useLocation:'मौजूदा जगह का उपयोग करें', locationDenied:'स्थान की अनुमति नहीं मिली। कृपया जगह खुद लिखें।', locationUnavailable:'मौजूदा जगह नहीं मिल सकी। कृपया जगह खुद लिखें।', locationReady:'आपकी मौजूदा जगह ली गई है।', reviewNormal:'सामान्य मोड में देखें', searchFailed:'अभी सक्रिय काम नहीं खोज सका। कृपया बाद में फिर प्रयास करें।', send:'भेजें', typeAnswer:'अपना जवाब यहां लिखें', switch:'सामान्य मोड पर जाएं', exit:'वॉइस मोड से बाहर जाएं', stop:'बोलना बंद करें', review:'सेशन की समीक्षा करें', reviewHelp:'सभी जानकारी जांच लें। आपकी पुष्टि के बिना कुछ भी सबमिट नहीं होगा।', confirm:'पुष्टि करके सबमिट करें', edit:'जानकारी बदलें', back:'बातचीत पर वापस जाएं', cancel:'सेशन रद्द करें', loginRequired:'जारी रखने से पहले लॉग इन या रजिस्टर करें। लॉग इन के बाद आपका वॉइस सेशन फिर शुरू होगा।', login:'लॉग इन', register:'रजिस्टर', normal:'सामान्य मोड में जारी रखें', ready:'तैयार', speaking:'सहायक बोल रहा है…', waiting:'आपके जवाब का इंतजार है…', processing:'आपका जवाब जांच रहा है…', unsupported:'इस ब्राउज़र में वॉइस पहचान उपलब्ध नहीं है। आप टाइप करके जारी रख सकते हैं।', noVoice:'इस भाषा के लिए उपयुक्त आवाज आपके डिवाइस में उपलब्ध नहीं है। टेक्स्ट से जारी रखें या हिंदी सिस्टम वॉइस इंस्टॉल करें।', micDenied:'माइक्रोफोन की अनुमति नहीं मिली। अनुमति दें या जवाब टाइप करें।', noSpeech:'आपका जवाब साफ सुनाई नहीं दिया। फिर कोशिश करें या टाइप करें।', error:'कुछ समस्या हुई। फिर कोशिश करें या टाइप करके जारी रखें।', submitted:'आपका काम सफलतापूर्वक पोस्ट हो गया है।', noResults:'उपलब्ध AllInOne डेमो डेटा में कोई मिलता-जुलता काम नहीं मिला। आप खोज बदल सकते हैं।', results:'मिलते-जुलते काम:', workTitle:'काम का नाम', details:'विवरण', workMode:'काम का तरीका', area:'स्थान', priceMode:'कीमत का तरीका', amount:'तय कीमत', budget:'बजट सीमा', date:'कब तक चाहिए', extra:'अतिरिक्त जरूरतें', phone:'संपर्क मोबाइल', skills:'कौशल और अनुभव', payment:'अपेक्षित भुगतान', schedule:'काम का प्रकार', availability:'कब से उपलब्ध हैं', online:'ऑनलाइन', offline:'ऑफलाइन', hybrid:'दोनों', fixed:'तय कीमत', proposal:'काम करने वाला कीमत बताए', range:'बजट सीमा', fullTime:'पूर्णकालिक', partTime:'अंशकालिक', temporary:'अस्थायी', project:'प्रोजेक्ट आधारित', anyArea:'कोई भी स्थान', noDetails:'कोई अतिरिक्त जानकारी नहीं', yes:'हाँ', no:'नहीं', cancelConfirm:'क्या आप यह सेशन रद्द करना चाहते हैं? जवाब सुरक्षित रखने के लिए ड्राफ्ट रखें।', keep:'ड्राफ्ट रखें', discard:'हटाएं', searchResults:'अब उपलब्ध AllInOne लिस्टिंग खोज रहा हूं।'
  }
};

const QUESTIONS: Record<Lang, Partial<Record<Step, string>>> = {
  'en-IN': {
    intent:COPY['en-IN']['welcome'], 'post-title':'What work would you like to post?', 'post-details':'Please describe the work in more detail.', 'post-mode':'Is this online work, offline work or hybrid work?', 'post-area':'Where should the work be completed?', 'post-price-mode':'How would you like to set the price: fixed price, worker proposal or budget range?', 'post-proposal':'Would you like workers to suggest their prices?', 'post-amount':'What amount are you willing to pay in rupees?', 'post-budget-range':'What is your minimum and maximum budget in rupees?', 'post-date':'When do you need this work completed? Say a date, today or tomorrow.', 'post-extra':'Would you like to add any additional requirements? You can say no.', 'post-phone':'Which mobile number should workers use to contact you? Say use my registered number or provide a 10 digit number.', 'post-consent':'Do you agree to share this contact number with interested workers? Say yes or no.', 'find-type':'What type of work are you looking for?', 'find-skills':'What skills or experience do you have?', 'find-mode':'Are you looking for online work, offline work or both?', 'find-area':'Which location would you prefer? You can say any location.', 'find-payment':'What payment or budget do you expect?', 'find-schedule':'Are you looking for full-time, part-time, temporary or project-based work?', 'find-availability':'When are you available to start?'
  },
  'te-IN': {
    intent:COPY['te-IN']['welcome'], 'post-title':'మీరు ఏ పనిని పోస్ట్ చేయాలనుకుంటున్నారు?', 'post-details':'ఆ పని గురించి మరింత వివరంగా చెప్పండి.', 'post-mode':'ఇది ఆన్‌లైన్ పనినా, ప్రత్యక్ష పనినా లేదా రెండూనా?', 'post-area':'ఈ పని ఏ ప్రాంతంలో చేయాలి?', 'post-price-mode':'ధరను ఎలా నిర్ణయించాలి? నిర్దిష్ట ధర, పని చేసే వ్యక్తి ధర సూచించడం లేదా బడ్జెట్ పరిధి?', 'post-proposal':'పని చేసే వ్యక్తులు తమ ధరను సూచించాలనుకుంటున్నారా?', 'post-amount':'మీరు ఎంత రూపాయలు చెల్లించాలనుకుంటున్నారు?', 'post-budget-range':'మీ కనిష్ట మరియు గరిష్ట బడ్జెట్ ఎంత రూపాయలు?', 'post-date':'ఈ పని ఎప్పటికి పూర్తి కావాలి? తేదీ, ఈరోజు లేదా రేపు చెప్పండి.', 'post-extra':'ఇంకా ఏవైనా అవసరాలు ఉన్నాయా? లేకపోతే వద్దు అని చెప్పండి.', 'post-phone':'పని చేసే వారు సంప్రదించడానికి ఏ మొబైల్ నంబర్ ఇవ్వాలి? రిజిస్టర్డ్ నంబర్ వాడండి అని చెప్పండి లేదా పది అంకెల నంబర్ చెప్పండి.', 'post-consent':'ఆసక్తి ఉన్నవారికి ఈ ఫోన్ నంబర్ చూపించడానికి అంగీకరిస్తారా? అవును లేదా కాదు అని చెప్పండి.', 'find-type':'మీరు ఎలాంటి పని కోసం చూస్తున్నారు?', 'find-skills':'మీ నైపుణ్యాలు మరియు అనుభవం ఏమిటి?', 'find-mode':'మీకు ఆన్‌లైన్ పని కావాలా, ప్రత్యక్ష పని కావాలా లేదా రెండూ కావాలా?', 'find-area':'మీకు ఏ ప్రాంతం అనుకూలం? ఏ ప్రాంతమైనా అని చెప్పవచ్చు.', 'find-payment':'మీరు ఎంత చెల్లింపు ఆశిస్తున్నారు?', 'find-schedule':'పూర్తి సమయం, పార్ట్ టైమ్, తాత్కాలికం లేదా ప్రాజెక్ట్ పని కావాలా?', 'find-availability':'మీరు ఎప్పటి నుంచి పని ప్రారంభించగలరు?'
  },
  'hi-IN': {
    intent:COPY['hi-IN']['welcome'], 'post-title':'आप कौन सा काम पोस्ट करना चाहते हैं?', 'post-details':'कृपया काम के बारे में विस्तार से बताएं।', 'post-mode':'यह ऑनलाइन, ऑफलाइन या दोनों तरह का काम है?', 'post-area':'यह काम किस स्थान पर करना है?', 'post-price-mode':'कीमत कैसे तय करें: तय कीमत, काम करने वाला कीमत बताए या बजट सीमा?', 'post-proposal':'क्या आप चाहते हैं कि काम करने वाले अपनी कीमत सुझाएं?', 'post-amount':'आप कितने रुपये देना चाहते हैं?', 'post-budget-range':'आपका न्यूनतम और अधिकतम बजट कितना है?', 'post-date':'यह काम कब तक पूरा चाहिए? तारीख, आज या कल बताएं।', 'post-extra':'क्या आप कोई अतिरिक्त जरूरत जोड़ना चाहते हैं? नहीं कह सकते हैं।', 'post-phone':'काम करने वाले आपसे किस मोबाइल नंबर पर संपर्क करें? पंजीकृत नंबर कहें या दस अंकों का नंबर बताएं।', 'post-consent':'क्या आप इच्छुक लोगों के साथ यह मोबाइल नंबर साझा करने की अनुमति देते हैं? हाँ या नहीं कहें।', 'find-type':'आप किस तरह का काम ढूंढ रहे हैं?', 'find-skills':'आपके कौशल और अनुभव क्या हैं?', 'find-mode':'आप ऑनलाइन, ऑफलाइन या दोनों तरह का काम चाहते हैं?', 'find-area':'आप कौन सा स्थान पसंद करेंगे? कोई भी स्थान कह सकते हैं।', 'find-payment':'आप कितने भुगतान की उम्मीद करते हैं?', 'find-schedule':'आप पूर्णकालिक, अंशकालिक, अस्थायी या प्रोजेक्ट आधारित काम चाहते हैं?', 'find-availability':'आप कब से काम शुरू कर सकते हैं?'
  }
};

@Component({
  selector: 'aio-voice-assistant', standalone: true, imports: [FormsModule, DatePipe],
  template: `
    @if (showChooser()) {
      <div class="aio-mode-backdrop" role="dialog" aria-modal="true" aria-labelledby="aio-mode-title">
        <section class="aio-mode-card">
          <div class="aio-brand"><span>✳</span> AllInOne</div><p class="aio-kicker">WELCOME</p>
          <h2 id="aio-mode-title">How would you like to use AllInOne?</h2>
          <p class="aio-muted">Choose your preferred way to interact. You can switch at any time.</p>
          <div class="aio-mode-options">
            <button class="aio-mode-option aio-voice-option" type="button" (click)="chooseVoice()"><span class="aio-option-icon">🎙️</span><strong>Voice Mode</strong><small>Speak or type. The assistant guides you one question at a time.</small></button>
            <button class="aio-mode-option" type="button" (click)="chooseNormal()"><span class="aio-option-icon">⌨️</span><strong>Normal Mode</strong><small>Use the website with forms, search boxes and buttons.</small></button>
          </div>@if (hasSession()) {<button class="aio-continue" type="button" (click)="resumeVoice()">Resume previous voice session</button>}<p class="aio-privacy">Microphone access is requested only when you choose to speak.</p>
        </section>
      </div>
    }
    @if (voiceOpen()) {
      <div class="aio-voice-backdrop" role="dialog" aria-modal="true" aria-labelledby="aio-assistant-title">
        <section class="aio-voice-panel">
          <header class="aio-voice-header"><div><span class="aio-brand-mark">✳</span><div><strong id="aio-assistant-title">{{t('assistant')}}</strong><small>Voice Mode · Guided conversation</small></div></div><button class="aio-close" type="button" (click)="switchToNormal()" [attr.aria-label]="t('switch')">✕</button></header>
          <div class="aio-language"><label for="aio-language">{{t('language')}}</label><select id="aio-language" [value]="language()" (change)="changeLanguage($any($event.target).value)"><option value="en-IN">English (India)</option><option value="te-IN">తెలుగు</option><option value="hi-IN">हिन्दी</option></select></div>
          @if (!started()) {<div class="aio-start-card"><div class="aio-orb">✳</div><h3>{{t('ready')}}</h3><p>{{t('welcome')}}</p><button class="aio-primary aio-start" type="button" (click)="startConversation()">{{t('start')}}</button>@if (!user()) {<div class="aio-auth-actions"><button class="aio-secondary" type="button" (click)="goLogin()">{{t('login')}}</button><button class="aio-secondary" type="button" (click)="goRegister()">{{t('register')}}</button><button class="aio-secondary" type="button" (click)="chooseNormal()">{{t('normal')}}</button></div>}</div>}
          @if (started()) {
            @if (flow() === 'review') {
              <section class="aio-review" aria-labelledby="aio-review-title">
                <h3 id="aio-review-title">{{t('review')}}</h3><p>{{t('reviewHelp')}}</p>
                <dl>@for (item of reviewItems(); track item.key) {<dt>{{item.label}}</dt><dd>{{item.value || '—'}} <button class="aio-review-edit" type="button" (click)="editReviewItem(item.key)">{{t('edit')}}</button></dd>}</dl>
                <div class="aio-review-actions"><button class="aio-primary" type="button" [disabled]="submitting()" (click)="confirmSubmit()">{{reviewKind() === 'post' ? t('reviewNormal') : t('confirm')}}</button><button class="aio-secondary" type="button" (click)="backToConversation()">{{t('back')}}</button><button class="aio-danger" type="button" (click)="requestCancel()">{{t('cancel')}}</button></div>
              </section>
            } @else {
              <div class="aio-state" [class.is-listening]="listening()" [class.is-speaking]="speaking()"><span>{{listening() ? '🎙️' : speaking() ? '🔊' : busy() ? '⏳' : '✳'}}</span><strong>{{status()}}</strong></div>
              <div class="aio-conversation" aria-live="polite" #chatWindow>@for (line of conversation(); track $index) {<div class="aio-message" [class.from-user]="line.from === 'user'"><small>{{line.from === 'user' ? t('you') : t('assistant')}} · {{line.at | date:'shortTime'}}</small><p>{{line.text}}</p></div>}</div>
              @if (!user()) {<div class="aio-auth-actions"><button class="aio-secondary" type="button" (click)="goLogin()">{{t('login')}}</button><button class="aio-secondary" type="button" (click)="goRegister()">{{t('register')}}</button><button class="aio-secondary" type="button" (click)="chooseNormal()">{{t('normal')}}</button></div>}
              @if (cancelPrompt()) {<div class="aio-cancel-card"><p>{{t('cancelConfirm')}}</p><button class="aio-secondary" type="button" (click)="cancelPrompt.set(false)">{{t('keep')}}</button><button class="aio-danger" type="button" (click)="discardSession()">{{t('discard')}}</button></div>}
              <div class="aio-controls"><button class="aio-primary" type="button" [disabled]="listening() || busy()" (click)="listen()">🎙️ {{t('listen')}}</button><button class="aio-secondary" type="button" (click)="repeat()">↻ {{t('repeat')}}</button><button class="aio-secondary" type="button" (click)="testVoice()">🔊 {{t('testVoice')}}</button>@if (step === 'post-area') {<button class="aio-location" type="button" (click)="requestLocation()">📍 {{t('useLocation')}}</button>}<button class="aio-secondary" type="button" (click)="stopSpeaking()">{{t('stop')}}</button><button class="aio-secondary" type="button" (click)="switchToNormal()">{{t('switch')}}</button></div>
              <div class="aio-manual-answer"><input #answerBox [(ngModel)]="typedAnswer" [placeholder]="t('typeAnswer')" (keydown.enter)="submitTyped()"><button type="button" (click)="submitTyped()">{{t('send')}}</button></div>
            }
          }
        </section>
      </div>
    }
    @if (!showChooser() && !voiceOpen()) {<div class="aio-floating-actions"><button class="aio-reopen" type="button" (click)="showChooser.set(true)">✳ Change mode</button>@if (hasSession()) {<button class="aio-continue" type="button" (click)="resumeVoice()">🎙️ Continue Voice Session</button>}</div>}
  `,
  styles: [`
    :host{font-family:inherit}.aio-mode-backdrop,.aio-voice-backdrop{position:fixed;inset:0;z-index:3000;background:rgba(8,25,48,.72);backdrop-filter:blur(6px);display:grid;place-items:center;padding:16px;overflow:hidden}.aio-mode-card,.aio-voice-panel{width:min(100%,700px);max-height:94dvh;overflow:auto;background:#fff;border-radius:22px;box-shadow:0 24px 90px #06152c55;color:#14243d}.aio-mode-card{padding:clamp(24px,5vw,48px);text-align:center}.aio-voice-backdrop{padding:0;background:#eef3f8}.aio-voice-panel{width:min(100%,980px);height:100dvh;max-height:none;border-radius:0;box-shadow:0 0 40px #102b5020;padding:18px 24px 16px}.aio-voice-header{border-bottom:1px solid #e4eaf2;padding-bottom:12px}.aio-language{justify-content:flex-end}.aio-language label{margin-right:auto;font-weight:700}.aio-conversation{flex:1;min-height:220px;max-height:none;background:linear-gradient(180deg,#f8fafc,#f2f6fb);border:1px solid #e7edf5;border-radius:16px;padding:18px}.aio-message{max-width:72%;border-radius:16px 16px 16px 4px;padding:12px 15px;box-shadow:0 3px 12px #102b5008}.aio-message.from-user{border-radius:16px 16px 4px 16px}.aio-controls{display:grid;grid-template-columns:auto auto auto auto auto;align-items:center}.aio-controls button{min-height:42px}.aio-location{border:1px solid #9ec1ef;background:#edf5ff;color:#1769d2;border-radius:9px;padding:10px 13px;font-weight:700}.aio-manual-answer{border-top:1px solid #e4eaf2;padding-top:12px}    .aio-review{display:flex;flex:1;flex-direction:column;min-height:0;overflow:hidden}.aio-review-edit{border:0;background:transparent;color:#1769d2;font-weight:700;padding:4px 6px}.aio-review-actions{flex:0 0 auto;background:#f7faff;padding-top:10px}.aio-floating-actions{bottom:16px}.aio-mode-card{max-width:760px}.aio-mode-option{min-height:190px}.aio-brand{font-size:1.4rem;font-weight:850;margin-bottom:24px}.aio-brand>span,.aio-brand-mark{display:inline-grid;place-items:center;background:#1769d2;color:#fff;border-radius:10px;width:32px;height:32px;margin-right:7px}.aio-kicker{color:#1769d2;font-size:.75rem;font-weight:800;letter-spacing:.12em}.aio-mode-card h2{font-size:clamp(1.5rem,4vw,2.2rem);margin:8px 0}.aio-muted,.aio-privacy{color:#66758a;line-height:1.6}.aio-mode-options{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:26px 0 18px}.aio-mode-option{border:1px solid #dce4ef;border-radius:16px;background:#fff;padding:22px 16px;display:flex;flex-direction:column;align-items:center;gap:10px;cursor:pointer;color:#14243d;min-height:170px}.aio-mode-option:hover,.aio-voice-option{border-color:#1769d2;background:#f3f8ff}.aio-option-icon{font-size:2rem}.aio-mode-option small{color:#66758a;line-height:1.5}.aio-privacy{font-size:.78rem}.aio-voice-panel{padding:20px;display:flex;flex-direction:column;gap:12px}.aio-voice-header{display:flex;align-items:center;justify-content:space-between}.aio-voice-header>div{display:flex;align-items:center;gap:10px}.aio-voice-header small{display:block;color:#66758a;margin-top:3px}.aio-close{border:0;background:#f1f4f8;border-radius:50%;width:38px;height:38px;font-size:1.1rem;cursor:pointer}.aio-language{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:.9rem}.aio-language select{border:1px solid #dce4ef;border-radius:8px;padding:9px;background:white}.aio-start-card{text-align:center;padding:20px 10px}.aio-start-card p{line-height:1.6;color:#66758a}.aio-orb{width:68px;height:68px;border-radius:50%;background:#eaf2ff;display:grid;place-items:center;margin:8px auto;color:#1769d2;font-size:2rem}.aio-state{display:flex;align-items:center;justify-content:center;gap:10px;color:#1769d2;padding:8px}.aio-state span{font-size:1.3rem}.aio-state.is-listening span{animation:aio-pulse 1.2s infinite}.aio-state.is-speaking{color:#14865d}.aio-conversation{display:flex;flex-direction:column;gap:10px;max-height:36dvh;overflow:auto;padding:5px}.aio-message{align-self:flex-start;background:#f2f5f9;border-radius:13px;padding:10px 13px;max-width:88%;overflow-wrap:anywhere}.aio-message.from-user{align-self:flex-end;background:#eaf2ff}.aio-message small{display:block;color:#66758a;font-size:.72rem;font-weight:700}.aio-message p{margin:4px 0 0;line-height:1.55;white-space:pre-wrap}.aio-controls,.aio-review-actions{display:flex;gap:8px;flex-wrap:wrap}.aio-controls button,.aio-review-actions button{border-radius:9px;padding:10px 13px;font-weight:700;cursor:pointer}.aio-primary{border:0;background:#1769d2;color:#fff}.aio-primary:disabled{opacity:.55}.aio-secondary{border:1px solid #dce4ef;background:white;color:#26364d}.aio-danger{border:1px solid #e6b8b8;background:#fff6f6;color:#a12a2a;border-radius:9px;padding:10px 13px}.aio-manual-answer{display:flex;gap:8px}.aio-manual-answer input{flex:1;min-width:0;border:1px solid #cbd5e1;border-radius:9px;padding:12px;font:inherit}.aio-manual-answer button{border:0;border-radius:9px;background:#1769d2;color:white;padding:0 17px;font-weight:700}.aio-review,.aio-cancel-card{border:1px solid #b9d3f7;border-radius:14px;padding:14px;background:#f7faff}.aio-review h3{margin:0 0 5px}.aio-review>p{color:#66758a;font-size:.88rem}.aio-review dl{display:grid;grid-template-columns:minmax(115px, .7fr) 1.3fr;gap:7px;margin:12px 0}.aio-review dt{font-weight:700;color:#52647c}.aio-review dd{margin:0;overflow-wrap:anywhere}.aio-floating-actions{position:fixed;right:18px;bottom:18px;z-index:1000;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.aio-reopen,.aio-continue{border:1px solid #cbd8e8;border-radius:999px;background:#fff;color:#1769d2;padding:10px 15px;font-weight:700;box-shadow:0 5px 20px #102b5020;cursor:pointer}.aio-continue{background:#1769d2;color:white}.aio-start{padding:12px 20px;border-radius:10px}.aio-auth-actions{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:12px}.aio-review-actions .aio-primary{flex:1}@keyframes aio-pulse{50%{transform:scale(1.13);opacity:.7}}@media(max-width:560px){.aio-mode-options{grid-template-columns:1fr}.aio-voice-panel{padding:14px}.aio-review dl{grid-template-columns:1fr;gap:3px}.aio-review dd{margin-bottom:7px}.aio-controls button{flex:1 1 42%}}
    @media(max-width:560px){.aio-voice-panel{padding:12px}.aio-controls{grid-template-columns:1fr 1fr}.aio-controls button{width:100%}.aio-message{max-width:88%}.aio-language{align-items:flex-end}.aio-language select{max-width:180px}.aio-manual-answer input{padding:10px}}
    .aio-start-card{margin:auto 0}.aio-auth-actions .aio-secondary,.aio-auth-actions .aio-primary{min-height:44px;padding:10px 18px;border-radius:10px;font-weight:700;cursor:pointer}.aio-language{justify-content:flex-start}.aio-language label{margin-right:0;white-space:nowrap}.aio-language select{flex:1;max-width:260px;margin-left:auto}.aio-message p{color:#14243d}.aio-voice-panel button:focus-visible,.aio-voice-panel input:focus-visible,.aio-mode-option:focus-visible{outline:3px solid #1769d255;outline-offset:2px}.aio-controls button{flex:1 1 auto}
    .aio-review dl{flex:1;min-height:0;overflow:auto;align-content:start}
    @media(max-width:600px){.aio-floating-actions{right:10px;bottom:10px}.aio-reopen{font-size:.75rem;padding:7px 11px}}
  `]
})
export class VoiceAssistantComponent implements OnInit, OnDestroy {
  readonly user = user;
  private readonly api = inject(ApiService);
  showChooser = signal(true); voiceOpen = signal(false); started = signal(false); listening = signal(false); speaking = signal(false); busy = signal(false); submitting = signal(false);
  language = signal<Lang>('en-IN'); status = signal('Choose a mode to begin.'); conversation = signal<ChatLine[]>([]); flow = signal<Flow>('intent'); reviewKind = signal<'post'|'find'>('post'); cancelPrompt = signal(false); hasSession = signal(false);
  typedAnswer = ''; step: Step = 'intent'; draft: Draft = {}; private searchText = ''; private searchArea = ''; private lastPrompt = ''; private recognition: any; private destroyed = false; private routerSubscription?: Subscription;

  constructor(private router: Router) {}
  ngOnInit(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
    this.restoreSession();
    if (sessionStorage.getItem('aio-voice-login-fresh') === '1') {
      sessionStorage.removeItem('aio-voice-login-fresh');
      this.conversation.set([]);
      this.draft = {};
      this.flow.set('intent');
      this.step = 'intent';
      this.searchText = '';
      this.searchArea = '';
      this.started.set(false);
      this.hasSession.set(false);
    }
    this.routerSubscription = this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      if (user() && sessionStorage.getItem('aio-voice-login-return') === '1') {
        sessionStorage.removeItem('aio-voice-login-return'); this.showChooser.set(false); this.voiceOpen.set(true); this.started.set(true); this.resumeVoice(true);
      }
    });
  }
  ngOnDestroy(): void { this.destroyed = true; this.routerSubscription?.unsubscribe(); this.stopListening(); this.stopSpeaking(); this.persistSession(); }
  t(key: string): string { return (COPY[this.language()] as Record<string, string>)[key] ?? key; }
  chooseVoice(): void {
    if (this.hasSession()) { this.resumeVoice(); return; }
    this.voiceOpen.set(true); this.showChooser.set(false); this.conversation.set([]); this.draft = {}; this.flow.set('intent'); this.step = 'intent'; this.started.set(false); this.language.set('en-IN'); this.status.set('Select your language, then start.');
  }
  chooseNormal(): void { this.stopListening(); this.stopSpeaking(); this.persistSession(); this.showChooser.set(false); this.voiceOpen.set(false); this.started.set(false); }
  startConversation(): void {
    this.started.set(true); this.voiceOpen.set(true); this.showChooser.set(false); this.hasSession.set(true);
    if (!user()) { this.requireLogin(); return; }
    this.ask(this.question('intent'));
  }
  changeLanguage(value: string): void {
    if (!['en-IN','te-IN','hi-IN'].includes(value)) return;
    this.stopListening(); this.stopSpeaking(); this.language.set(value as Lang); this.persistSession();
    if (this.started() && this.step !== 'review') this.ask(this.question(this.step));
  }
  private question(step: Step): string { return QUESTIONS[this.language()][step] ?? COPY[this.language()].error; }
  private addAssistant(text: string): void { this.lastPrompt = text; this.conversation.update(lines => [...lines, {from:'assistant', text, at:Date.now()}]); this.persistSession(); }
  private addUser(text: string): void { this.conversation.update(lines => [...lines, {from:'user', text, at:Date.now()}]); this.persistSession(); }
  private ask(text: string): void {
    this.stopListening();
    this.addAssistant(text);
    this.status.set(this.t('speaking'));
    this.speak(text, () => {
      if (!this.destroyed && this.started() && this.flow() !== 'review') {
        if (this.status() === this.t('noVoice')) return;
        this.status.set(this.t('waiting'));
        this.listen();
      }
    });
  }
  private speak(text: string, done?: () => void): void {
    this.stopSpeaking();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) { this.status.set(this.t('noVoice')); done?.(); return; }
    const synth = window.speechSynthesis; const voices = synth.getVoices();
    if (!voices.length) {
      let settled = false;
      const fallback = window.setTimeout(() => {
        if (settled || this.destroyed) return;
        settled = true;
        synth.onvoiceschanged = null;
        this.status.set(this.t('noVoice'));
        done?.();
      }, 1500);
      synth.onvoiceschanged = () => {
        if (settled || this.destroyed) return;
        settled = true;
        window.clearTimeout(fallback);
        this.speak(text, done);
      };
      return;
    }
    const locale = this.language().toLowerCase();
    const prefix = locale.slice(0, 2);
    const voice = voices.find(v => v.lang.replace('_', '-').toLowerCase() === locale)
      ?? voices.find(v => v.lang.replace('_', '-').toLowerCase().startsWith(prefix))
      ?? null;
    if (!voice) { this.status.set(this.t('noVoice')); done?.(); return; }
    const utterance = new SpeechSynthesisUtterance(text); utterance.lang = this.language(); utterance.voice = voice; utterance.volume = 1; utterance.rate = this.language()==='te-IN' ? 0.86 : this.language()==='hi-IN' ? 0.9 : 0.94; utterance.pitch = 1;
    utterance.onstart = () => this.speaking.set(true); utterance.onend = () => { this.speaking.set(false); done?.(); }; utterance.onerror = () => { this.speaking.set(false); this.status.set(this.t('noVoice')); done?.(); };
    synth.resume();
    synth.speak(utterance);
  }
  testVoice(): void {
    const sample = this.language() === 'te-IN'
      ? 'నమస్కారం. AllInOne వాయిస్ పరీక్ష.'
      : this.language() === 'hi-IN'
        ? 'नमस्ते. AllInOne आवाज़ की जांच.'
        : 'Hello. This is the AllInOne voice test.';
    this.speak(sample);
  }
  stopSpeaking(): void { if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel(); this.speaking.set(false); }
  listen(): void {
    if (!this.started() || this.flow()==='review' || this.listening() || this.speaking()) return;
    if (typeof window === 'undefined') { this.status.set(this.t('unsupported')); return; }
    const w = window as any; const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Recognition) { this.status.set(this.t('unsupported')); return; }
    this.stopListening();
    try {
      const rec = new Recognition(); this.recognition = rec; rec.lang = this.language(); rec.continuous = false; rec.interimResults = true; rec.maxAlternatives = 1;
      let finalText = ''; let recognitionError = false;
      rec.onstart = () => { this.listening.set(true); this.status.set(this.t('listening')); };
      rec.onresult = (event: any) => { let interim = ''; for (let i=event.resultIndex; i<event.results.length; i++) { const text = String(event.results[i][0]?.transcript ?? '').trim(); if (event.results[i].isFinal) finalText += `${text} `; else interim += text; } if (interim) this.status.set(`${this.t('listening')} ${interim}`); };
      rec.onerror = (event: any) => { recognitionError = true; this.listening.set(false); this.status.set(event.error === 'not-allowed' || event.error === 'service-not-allowed' ? this.t('micDenied') : this.t('noSpeech')); };
      rec.onend = () => { this.listening.set(false); const text = finalText.trim(); if (text && this.started()) this.acceptAnswer(text); else if (this.started() && !this.speaking() && !recognitionError) this.status.set(this.t('noSpeech')); };
      rec.start();
    } catch { this.listening.set(false); this.status.set(this.t('error')); }
  }
  private stopListening(): void { try { if (this.recognition) { this.recognition.onresult = null; this.recognition.onerror = null; this.recognition.onend = null; this.recognition.stop(); } } catch {} this.recognition = null; this.listening.set(false); }
  submitTyped(): void { const text = this.typedAnswer.trim(); if (!text || !this.started()) return; this.typedAnswer=''; this.stopListening(); this.stopSpeaking(); this.acceptAnswer(text); }
  private acceptAnswer(text: string): void { if (!text.trim()) { this.status.set(this.t('noSpeech')); return; } this.addUser(text.trim()); this.busy.set(true); this.status.set(this.t('processing')); this.process(text.trim()); this.busy.set(false); }
  repeat(): void { if (this.lastPrompt) this.speak(this.lastPrompt, () => { if (this.flow()!=='review') this.listen(); }); }
  requestLocation(): void {
    if (!navigator.geolocation) { this.ask(this.t('locationUnavailable')); return; }
    this.stopListening();
    this.status.set(this.t('processing'));
    navigator.geolocation.getCurrentPosition(
      position => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        this.draft.latitude = lat;
        this.draft.longitude = lng;
        this.draft.locationText = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        this.draft.area = 'Other';
        this.addUser(this.t('useLocation'));
        this.step = 'post-price-mode';
        this.persistSession();
        this.ask(`${this.t('locationReady')} ${this.question(this.step)}`);
      },
      error => {
        this.ask(error.code === 1 ? this.t('locationDenied') : this.t('locationUnavailable'));
      },
      {enableHighAccuracy:true, timeout:10000, maximumAge:300000}
    );
  }

  private process(answer: string): void {
    const value = answer.trim(); const lower = value.toLocaleLowerCase();
    if (/\b(login|log in|sign in)\b|లాగిన్|लॉग इन|लॉगिन/i.test(value) && !user()) { this.goLogin(); return; }
    if (this.isCommand(lower,'cancel')) { this.requestCancel(); return; }
    if (this.isCommand(lower,'repeat')) { this.repeat(); return; }
    if (this.isCommand(lower,'back')) { this.goBack(); return; }
    if (this.step === 'intent') {
      if (this.isCommand(lower,'post')) { if (!user()) { this.requireLogin(); return; } this.flow.set('post'); this.draft={phone:user()?.phone ?? ''}; this.step='post-title'; this.ask(this.question(this.step)); return; }
      if (this.isCommand(lower,'find')) { if (!user()) { this.requireLogin(); return; } this.flow.set('find'); this.step='find-type'; this.ask(this.question(this.step)); return; }
      this.ask(this.question('intent')); return;
    }
    switch (this.step) {
      case 'post-title': this.draft.title=value.slice(0,120); this.draft.type=findType(value)||'Other'; this.step='post-details'; break;
      case 'post-details': this.draft.details=this.isNo(value)?'':value.slice(0,1000); this.step='post-mode'; break;
      case 'post-mode': { const selected=this.pick(value,['online','offline','hybrid'],''); if(!selected){this.ask(this.question('post-mode'));return;} this.draft.workMode=selected; this.step=selected==='online'?'post-price-mode':'post-area'; break; }
      case 'post-area':
        if (/current location|my location|ప్రస్తుత ప్రాంతం|ప్రస్తుత లొకేషన్|मौजूदा जगह|मेरी जगह/i.test(value)) { this.requestLocation(); return; }
        this.draft.area=this.isAny(value)?'Other':value;
        this.draft.locationText=value;
        this.step='post-price-mode';
        break;
      case 'post-price-mode': { const selected=this.pick(value,['fixed','proposal','range'],''); if(!selected){this.ask(this.question('post-price-mode'));return;} this.draft.priceMode=selected; this.step=selected==='range'?'post-budget-range':selected==='proposal'?'post-proposal':'post-amount'; break; }
      case 'post-proposal': { if(this.isYes(value)){this.draft.amount=0;this.step='post-date';break;} if(this.isNo(value)){this.step='post-amount';break;} this.ask(this.question('post-proposal'));return; }
      case 'post-amount': { const n=this.number(value); if (!n) { this.ask(this.language()==='te-IN'?'దయచేసి సరైన రూపాయల మొత్తాన్ని చెప్పండి.':this.language()==='hi-IN'?'कृपया सही रुपये की राशि बताएं।':'Please provide a valid amount in rupees.'); return; } this.draft.amount=n; this.step='post-date'; break; }
      case 'post-budget-range': { const nums=value.match(/\d+/g)?.map(Number) ?? []; if(nums.length<2 || nums[0]<=0 || nums[1]<nums[0]) { this.ask(this.language()==='te-IN'?'కనిష్ట మరియు గరిష్ట బడ్జెట్‌ను చెప్పండి.':this.language()==='hi-IN'?'न्यूनतम और अधिकतम बजट बताएं।':'Please provide a valid minimum and maximum budget.'); return; } this.draft.minBudget=nums[0]; this.draft.maxBudget=nums[1]; this.draft.amount=nums[1]; this.step='post-date'; break; }
      case 'post-date': { const date=this.parseDate(value); if(!date){this.ask(this.language()==='te-IN'?'దయచేసి సరైన తేదీ చెప్పండి.':this.language()==='hi-IN'?'कृपया सही तारीख बताएं।':'Please provide a valid date.');return;} this.draft.date=date; this.step='post-extra'; break; }
      case 'post-extra': this.draft.extra=this.isNo(value)?'':value; this.step='post-phone'; break;
      case 'post-phone': { const phone=/registered|my number|రిజిస్టర్డ్|పాత నంబర్|पंजीकृत/i.test(lower)?user()?.phone??'':value.replace(/\D/g,'').slice(-10); if(!/^[6-9]\d{9}$/.test(phone)){this.ask(this.language()==='te-IN'?'పది అంకెల మొబైల్ నంబర్ చెప్పండి.':this.language()==='hi-IN'?'दस अंकों का मोबाइल नंबर बताएं।':'Please provide a valid 10 digit mobile number.');return;} this.draft.phone=phone; this.step='post-consent'; break; }
      case 'post-consent': if(this.isYes(value)){this.draft.consent=true;this.toReview();return;} if(this.isNo(value)){this.ask(this.language()==='te-IN'?'ఫోన్ నంబర్ పంచుకోవడానికి అనుమతి అవసరం. సాధారణ మోడ్‌కు మారవచ్చు లేదా సెషన్ రద్దు చేయవచ్చు.':this.language()==='hi-IN'?'फोन नंबर साझा करने की अनुमति जरूरी है। आप सामान्य मोड में जा सकते हैं या सेशन रद्द कर सकते हैं।':'Consent is required to share the contact number. You can switch to Normal Mode or cancel.');return;} this.ask(this.question(this.step));return;
      case 'find-type': this.searchText=value; this.step='find-skills'; break;
      case 'find-skills': this.draft.skills=value; this.step='find-mode'; break;
      case 'find-mode': { const selected=this.pick(value,['online','offline','hybrid'],''); if(!selected){this.ask(this.question('find-mode'));return;} this.draft.workMode=selected; this.step='find-area'; break; }
      case 'find-area': this.searchArea=this.isAny(value)?'':value; this.draft.area=this.searchArea; this.step='find-payment'; break;
      case 'find-payment': this.draft.amount=this.number(value)||0; this.draft.details=value; this.step='find-schedule'; break;
      case 'find-schedule': { const selected = this.pick(value,['fullTime','partTime','temporary','project'],''); if (!selected) { this.ask(this.question('find-schedule')); return; } this.draft.schedule=selected; this.step='find-availability'; break; }
      case 'find-availability': this.draft.availability=value; this.toReview(); return;
      default: return;
    }
    this.persistSession(); this.ask(this.question(this.step));
  }
  private requireLogin(): void { this.addAssistant(this.t('loginRequired')); this.status.set(this.t('loginRequired')); this.speak(this.t('loginRequired')); this.persistSession(); try{sessionStorage.setItem('aio-voice-login-return','1');sessionStorage.setItem('aio-voice-session',JSON.stringify(this.snapshot()));}catch{} }
  goRegister(): void { this.persistSession(); sessionStorage.setItem('aio-voice-login-return','1'); this.router.navigateByUrl('/signup'); }
  goLogin(): void { this.persistSession(); sessionStorage.setItem('aio-voice-login-return','1'); this.router.navigateByUrl('/login'); }
  private toReview(): void { this.reviewKind.set(this.flow() === 'find' ? 'find' : 'post'); this.flow.set('review'); this.step='review' as Step; this.addAssistant(this.t('reviewHelp')); this.status.set(this.t('review')); this.speak(this.t('reviewHelp')); this.persistSession(); }
  reviewItems(): Array<{key:string;label:string;value:string}> {
    const d=this.draft; const c=COPY[this.language()];
    if(this.reviewKind()==='find') return [
      {key:'title',label:c.workTitle,value:this.searchText},{key:'skills',label:c.skills,value:d.skills||''},{key:'mode',label:c.workMode,value:this.modeLabel(d.workMode)},{key:'area',label:c.area,value:d.area||c.anyArea},{key:'payment',label:c.payment,value:d.details||''},{key:'schedule',label:c.schedule,value:this.scheduleLabel(d.schedule)},{key:'availability',label:c.availability,value:d.availability||''}
    ];
    return [{key:'title',label:c.workTitle,value:d.title||''},{key:'details',label:c.details,value:d.details||''},{key:'mode',label:c.workMode,value:this.modeLabel(d.workMode)},{key:'area',label:c.area,value:d.workMode==='online'?c.online:(d.locationText||d.area||'' )},{key:'price',label:c.priceMode,value:this.priceLabel(d.priceMode)},{key:'amount',label:d.priceMode==='range'?c.budget:c.amount,value:d.priceMode==='proposal'?c.proposal:d.priceMode==='range'?`₹${d.minBudget} – ₹${d.maxBudget}`:`₹${d.amount||''}`},{key:'date',label:c.date,value:d.date||''},{key:'extra',label:c.extra,value:d.extra||c.noDetails},{key:'phone',label:c.phone,value:d.phone||''}];
  }
  async confirmSubmit(): Promise<void> {
    if(this.submitting()) return;
    if(this.reviewKind()==='post') { this.switchToNormal(); return; }
    this.submitting.set(true);
    try {
      const matches=await firstValueFrom(this.api.searchJobs({q:this.searchText,area:this.searchArea}));
      const msg=matches.length
        ? `${this.t('results')} ${matches.slice(0,5).map(job=>`${job.title} – ${job.area} – ₹${job.amount ?? job.maxBudget ?? ''}`).join('; ')}`
        : this.t('noResults');
      this.addAssistant(msg);
      this.status.set(msg);
      this.speak(msg);
    } catch {
      const message = this.t('searchFailed');
      this.addAssistant(message);
      this.status.set(message);
      this.speak(message);
    } finally {
      this.submitting.set(false);
      this.persistSession();
    }
  }
  editDetails(): void { this.backToConversation(); }
  editReviewItem(key: string): void {
    const stepByKey: Record<string, Step> = {
      title:'post-title', details:'post-details', mode:'post-mode', area:'post-area',
      price:'post-price-mode', amount:'post-amount', date:'post-date', extra:'post-extra',
      phone:'post-phone', skills:'find-skills', payment:'find-payment', schedule:'find-schedule',
      availability:'find-availability'
    };
    const step = stepByKey[key];
    if (!step) return;
    this.flow.set(this.reviewKind());
    this.step = step;
    this.ask(this.question(step));
  }
  backToConversation(): void {
    // Resume at the last collected field so the user can correct the latest answer.
    this.flow.set(this.reviewKind());
    this.step = this.reviewKind() === 'post' ? 'post-consent' : 'find-availability';
    this.ask(this.question(this.step));
  }
  requestCancel(): void { this.stopListening(); this.stopSpeaking(); this.cancelPrompt.set(true); }
  discardSession(): void { this.stopListening(); this.stopSpeaking(); this.cancelPrompt.set(false); this.draft={};this.conversation.set([]);this.flow.set('intent');this.step='intent';this.searchText='';this.searchArea='';this.started.set(false);this.voiceOpen.set(false);this.hasSession.set(false);try{sessionStorage.removeItem('aio-voice-session');sessionStorage.removeItem('aio-voice-draft');}catch{} }
  private isCommand(v:string, kind:'cancel'|'repeat'|'back'|'post'|'find'):boolean {
    const patterns:Record<typeof kind,RegExp>={cancel:/\b(cancel|exit voice|discard session|never mind)\b|రద్దు చేయి|సెషన్ రద్దు|कैंसल|रद्द करें|सेशन रद्द/i,repeat:/\b(repeat|say again)\b|మళ్లీ చెప్పు|మళ్ళీ చెప్పండి|दोहराएं|फिर से बताएं/i,back:/\b(go back|previous question)\b|వెనక్కి|మునుపటి ప్రశ్న|पीछे|पिछला सवाल/i,post:/\b(post|publish|create a job|post work)\b|పని.*(పోస్ట్|ఇవ్వాలి)|పని ఇవ్వాలి|काम.*(पोस्ट|डाल)|काम पोस्ट/i,find:/\b(find|search|look for work|find work)\b|పని వెత|పని కావాలి|ఉద్యోగం వెత|काम ढूंढ|काम चाहिए|नौकरी खोज/i}; return patterns[kind].test(v);
  }
  private isYes(v:string):boolean{return /^(yes|yeah|y|అవును|సరే|हाँ|हां|जी हाँ)$/i.test(v.trim());}
  private isNo(v:string):boolean{return /^(no|nope|లేదు|కాదు|వద్దు|नहीं)$/i.test(v.trim());}
  private isAny(v:string):boolean{return /anywhere|any location|ఎక్కడైనా|ఏ ప్రాంతమైనా|कहीं भी|कोई भी स्थान/i.test(v);}
  private pick(v:string, values:string[], fallback:string):string { const patterns:Record<string,RegExp>={online:/online|ఆన్‌లైన్|ऑनलाइन/i,offline:/offline|ఆఫ్.?లైన్|ऑफ.?लाइन|ప్రత్యక్ష/i,hybrid:/hybrid|both|రెండూ|दोनों/i,fixed:/fixed|నిర్దిష్ట|तय.?कीमत/i,proposal:/proposal|suggest|సూచించ|कीमत.?बताए/i,range:/range|budget|పరిధి|सीमा/i,fullTime:/full.?time|పూర్తి.?సమయం|पूर्णकालिक/i,partTime:/part.?time|పార్ట్.?టైమ్|अंशकालिक/i,temporary:/temporary|తాత్కాలిక|अस्थायी/i,project:/project|ప్రాజెక్ట్|प्रोजेक्ट/i}; return values.find(x=>patterns[x]?.test(v))??fallback; }
  private number(v:string):number { const m=v.replace(/,/g,'').match(/\d+(?:\.\d+)?/); return m?Math.round(Number(m[0])):0; }
  private parseDate(v:string):string|null { const now=new Date(); if(/today|ఈరోజు|आज/i.test(v))return today(); if(/tomorrow|రేపు|कल/i.test(v)){ const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; } const m=v.match(/(\d{1,2})[\s/-]+(\d{1,2})[\s/-]+(\d{4})/); if(m){const d=new Date(+m[3],+m[2]-1,+m[1]);if(d.getDate()===+m[1]&&d.getMonth()===+m[2]-1&&d>=new Date(now.getFullYear(),now.getMonth(),now.getDate()))return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;} const d=new Date(v); return !Number.isNaN(d.getTime())&&d>=new Date(now.getFullYear(),now.getMonth(),now.getDate())?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`:null; }
  private modeLabel(v?:string):string {const c=COPY[this.language()];return v==='online'?c.online:v==='hybrid'?c.hybrid:c.offline;}
  private priceLabel(v?:string):string {const c=COPY[this.language()];return v==='proposal'?c.proposal:v==='range'?c.range:c.fixed;}
  private scheduleLabel(v?:string):string {const c=COPY[this.language()];return v==='fullTime'?c.fullTime:v==='partTime'?c.partTime:v==='temporary'?c['temporary']:c['project'];}
  private goBack():void { const previous:Partial<Record<Step,Step>>={'post-details':'post-title','post-mode':'post-details','post-area':'post-mode','post-price-mode':'post-area','post-proposal':'post-price-mode','post-amount':'post-price-mode','post-budget-range':'post-price-mode','post-date':'post-proposal','post-extra':'post-date','post-phone':'post-extra','post-consent':'post-phone','find-skills':'find-type','find-mode':'find-skills','find-area':'find-mode','find-payment':'find-area','find-schedule':'find-payment','find-availability':'find-schedule'}; this.step=previous[this.step]??'intent';this.ask(this.question(this.step)); }
  switchToNormal():void { this.stopListening();this.stopSpeaking();this.persistSession();this.hasSession.set(this.conversation().length>0);const effectiveFlow=this.flow()==='review'?this.reviewKind():this.flow();const payload={draft:this.draft,conversation:this.conversation().map(x=>({from:x.from,text:x.text})),language:this.language(),searchText:this.searchText,searchArea:this.searchArea,flow:effectiveFlow,step:this.step};try{sessionStorage.setItem('aio-voice-draft',JSON.stringify(payload));sessionStorage.setItem('aio-voice-session',JSON.stringify(this.snapshot()));}catch{}this.voiceOpen.set(false);this.started.set(false);this.showChooser.set(false);if((this.flow()==='post')||(this.flow()==='review'&&this.reviewKind()==='post'))this.router.navigateByUrl('/post');else if(this.flow()==='find'||(this.flow()==='review'&&this.reviewKind()==='find'))this.router.navigate(['/jobs'],{queryParams:{q:this.searchText,area:this.searchArea||null}});else this.router.navigateByUrl('/'); }
  resumeVoice(afterLogin = false):void {
    if(afterLogin && sessionStorage.getItem('aio-voice-login-fresh') === '1') {
      sessionStorage.removeItem('aio-voice-login-fresh');
      this.conversation.set([]);
      this.draft = {};
      this.flow.set('intent');
      this.step = 'intent';
      this.searchText = '';
      this.searchArea = '';
      this.hasSession.set(false);
    } else {
      this.restoreSession();
    }
    this.voiceOpen.set(true); this.showChooser.set(false); this.started.set(true);
    if(afterLogin) {
      if(this.flow()==='review') { this.ask(this.t('reviewHelp')); }
      else if(this.step==='intent') { this.ask(this.question('intent')); }
      else { this.ask(this.question(this.step)); }
    } else if(this.lastPrompt) { this.speak(this.lastPrompt); }
  }
  private snapshot():any {return {language:this.language(),conversation:this.conversation(),flow:this.flow(),reviewKind:this.reviewKind(),step:this.step,draft:this.draft,searchText:this.searchText,searchArea:this.searchArea,started:this.started()};}
  private persistSession():void {try{sessionStorage.setItem('aio-voice-session',JSON.stringify(this.snapshot()));}catch{}}
  private restoreSession():void {try{const raw=sessionStorage.getItem('aio-voice-session');if(!raw)return;const s=JSON.parse(raw);if(!s||!s.conversation?.length)return;this.language.set(s.language??'en-IN');this.conversation.set(s.conversation);this.flow.set(s.flow??'intent');this.reviewKind.set(s.reviewKind??'post');this.step=s.step??'intent';this.draft=s.draft??{};this.searchText=s.searchText??'';this.searchArea=s.searchArea??'';this.started.set(false);this.hasSession.set(true);this.lastPrompt=[...this.conversation()].reverse().find(x=>x.from==='assistant')?.text??'';}catch{sessionStorage.removeItem('aio-voice-session');}}
}
