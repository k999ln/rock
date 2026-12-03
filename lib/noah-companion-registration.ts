import type { NoahCharacterId } from './noah-companion.ts';
import type { RegistrationState } from './noah-registration-contract.ts';

export type RegistrationCompanionStage = RegistrationState | 'missing' | 'ready' | 'manualMissing' | 'manualReady' | 'sending' | 'checking' | 'connected' | 'cooldown' | 'unavailable';
type Dialogue = readonly [string, string, string, string, string, string];

const lines = {
  missing: {
    tora: ['保存した情報から{saved}項目を用意したよ。必須欄はあと{missing}項目！', 'I filled in some fields for you from memory: {saved}. Required fields left: {missing}!', '我用保存的信息填好了{saved}项。还有{missing}个必填项！', '저장한 정보로 {saved}개를 채웠어. 필수 항목은 이제 {missing}개 남았어!', '¡Ya usé tus datos guardados! Campos rellenados: {saved}. Obligatorios pendientes: {missing}.', 'عبّأت من بياناتك المحفوظة {saved} من الحقول. بقي من الحقول المطلوبة {missing}!'],
    mugi: ['保存した情報から{saved}項目を用意したよ。必須欄はあと{missing}項目、ひとつずつ埋めようね。', 'I used your saved details to fill in {saved}. We can take the remaining required fields one at a time ({missing} left).', '我用保存的信息填好了{saved}项。还有{missing}个必填项，我们慢慢来。', '저장한 정보로 {saved}개를 채웠어. 남은 필수 항목 {missing}개는 하나씩 적어 보자.', 'He rellenado {saved} con tus datos guardados. Quedan {missing} campos obligatorios. Vamos paso a paso.', 'عبّأت {saved} من الحقول ببياناتك المحفوظة. بقي من الحقول المطلوبة {missing}، فلنملأها على مهل.'],
    sora: ['保存した情報と照合して、{saved}項目を用意したよ。必須欄はあと{missing}項目だね。', 'I matched {saved} fields to your saved details. Required fields still empty: {missing}.', '我核对了保存的信息，填好了{saved}项。还有{missing}个必填项空着。', '저장한 정보와 대조해서 {saved}개를 채웠어. 아직 비어 있는 필수 항목은 {missing}개야.', 'He cotejado tus datos guardados y rellenado {saved}. Campos obligatorios aún vacíos: {missing}.', 'طابقت بياناتك المحفوظة وعبّأت {saved} من الحقول. ما زال عدد الحقول المطلوبة الفارغة {missing}.'],
  },
  ready: {
    tora: ['保存した情報から{saved}項目を用意したよ。必須欄はそろったね！ 送る前に見てみよう。', 'I filled in {saved} from memory. All the required fields are filled! Take a look before you send.', '我用保存的信息填好了{saved}项。所有必填项都齐了！发送前看一眼吧。', '저장한 정보로 {saved}개를 채웠어. 필수 항목이 다 찼네! 보내기 전에 살펴보자.', 'He rellenado {saved} con tus datos guardados. ¡Ya están todos los obligatorios! Échales un vistazo antes de enviarlos.', 'عبّأت {saved} من الحقول ببياناتك المحفوظة. اكتملت كل الحقول المطلوبة! لنراجعها قبل الإرسال.'],
    mugi: ['保存した情報から{saved}項目を用意したよ。必須欄はそろったから、ゆっくり確認してね。', 'I filled in {saved} with your saved details. All the required fields are filled. Take your time checking them.', '我用保存的信息填好了{saved}项。所有必填项都齐了，可以慢慢检查。', '저장한 정보로 {saved}개를 채웠어. 필수 항목이 다 찼으니 천천히 확인해 줘.', 'He rellenado {saved} con tus datos guardados. Ya están todos los obligatorios. Revísalos con calma.', 'عبّأت {saved} من الحقول ببياناتك المحفوظة. اكتملت الحقول المطلوبة، فراجعها على مهل.'],
    sora: ['保存した情報と照合して、{saved}項目を用意したよ。必須欄はそろったね。送信内容を確かめよう。', 'I matched {saved} fields to your saved details. Every required field is filled. Let’s check what will be sent.', '我核对了保存的信息，填好了{saved}项。必填项已齐，我们确认一下将要发送的内容吧。', '저장한 정보와 대조해서 {saved}개를 채웠어. 필수 항목이 다 찼어. 보낼 내용을 확인하자.', 'He cotejado tus datos guardados y rellenado {saved}. Todos los obligatorios están completos. Comprobemos qué se enviará.', 'طابقت بياناتك المحفوظة وعبّأت {saved} من الحقول. اكتملت الحقول المطلوبة. لنتحقق مما سيُرسل.'],
  },
  manualMissing: {
    tora: ['必須欄はあと{missing}項目！ 一緒に埋めよう。', 'Required fields left: {missing}! Let’s fill them in.', '还有{missing}个必填项！一起填吧。', '필수 항목이 {missing}개 남았어! 같이 채우자.', 'Campos obligatorios pendientes: {missing}. ¡Vamos a rellenarlos!', 'بقي من الحقول المطلوبة {missing}! لنملأها معًا.'],
    mugi: ['必須欄はあと{missing}項目あるよ。ひとつずつで大丈夫。', 'Required fields left: {missing}. One at a time is fine.', '还有{missing}个必填项，一项一项来就好。', '필수 항목이 {missing}개 남았어. 하나씩 적으면 돼.', 'Campos obligatorios pendientes: {missing}. Podemos ir de uno en uno.', 'بقي من الحقول المطلوبة {missing}. لا بأس بأن نملأها واحدًا تلو الآخر.'],
    sora: ['必須欄はあと{missing}項目だね。印が付いた欄を確認しよう。', 'Required fields still empty: {missing}. Look for the required labels.', '还有{missing}个必填项空着，看看带必填标记的栏位吧。', '비어 있는 필수 항목은 {missing}개야. 필수 표시가 있는 칸을 확인하자.', 'Campos obligatorios aún vacíos: {missing}. Busca las marcas de campo obligatorio.', 'ما زال عدد الحقول المطلوبة الفارغة {missing}. لنتفقد الحقول التي تحمل علامة «مطلوب».'],
  },
  manualReady: {
    tora: ['必須欄はそろったね！ 送る前に見てみよう。', 'All required fields are filled! Take a look before you send.', '必填项都齐了！发送前看一眼吧。', '필수 항목이 다 찼네! 보내기 전에 살펴보자.', '¡Ya están todos los campos obligatorios! Échales un vistazo antes de enviarlos.', 'اكتملت الحقول المطلوبة! لنراجعها قبل الإرسال.'],
    mugi: ['必須欄はそろったよ。ゆっくり確認してね。', 'All the required fields are filled. Take your time checking them.', '必填项都齐了，慢慢检查吧。', '필수 항목이 다 찼어. 천천히 확인해 줘.', 'Ya están todos los campos obligatorios. Revísalos con calma.', 'اكتملت الحقول المطلوبة. راجعها على مهل.'],
    sora: ['必須欄はそろったね。送信先と内容を確かめよう。', 'Every required field is filled. Let’s check the recipient and the details.', '必填项已齐。我们确认一下接收方和发送内容吧。', '필수 항목이 다 찼어. 보낼 곳과 내용을 확인하자.', 'Todos los campos obligatorios están completos. Comprobemos el destino y los datos.', 'اكتملت الحقول المطلوبة. لنتحقق من الجهة المستلمة والبيانات.'],
  },
  sending: {
    tora: ['よし、登録の依頼を送っているよ！', 'Here we go! I’m sending your registration request.', '好，这就发送注册请求！', '좋아, 등록 요청을 보내고 있어!', '¡Allá va! Estoy enviando tu solicitud de registro.', 'هيا بنا! أرسل طلب التسجيل الآن.'],
    mugi: ['いま、登録の依頼を送っているよ。', 'I’m sending your registration request now.', '我正在发送注册请求哦。', '지금 등록 요청을 보내고 있어.', 'Ahora estoy enviando tu solicitud de registro.', 'أرسل طلب التسجيل الآن.'],
    sora: ['登録の依頼を送信中だよ。受付結果を待とう。', 'I’m sending the request. Let’s wait for a reply.', '正在发送注册请求，我们等回执吧。', '등록 요청을 보내는 중이야. 접수 결과를 기다리자.', 'Estoy enviando la solicitud. Esperemos la respuesta.', 'أرسل طلب التسجيل. لننتظر الرد.'],
  },
  checking: {
    tora: ['この登録、どこまで進んだか確かめよう！', 'Let’s see how far this registration has got!', '来看看这次注册进行到哪一步了！', '이 등록이 어디까지 진행됐는지 살펴보자!', '¡Veamos cómo va este registro!', 'لنرَ إلى أين وصل هذا التسجيل!'],
    mugi: ['同じ登録の状況を一緒に確かめようね。', 'Let’s check on this same registration together.', '我们一起看看这次注册的进度吧。', '같은 등록이 어떻게 되고 있는지 같이 살펴보자.', 'Veamos juntos cómo va este mismo registro.', 'لنتحقق معًا من حالة طلب التسجيل نفسه.'],
    sora: ['同じ依頼の受付状況を確認しよう。', 'Let’s check the status of the original request.', '我们来核实原请求的受理情况吧。', '원래 요청의 접수 상태를 확인하자.', 'Comprobemos el estado de la solicitud original.', 'لنتحقق من حالة الطلب الأصلي.'],
  },
  running: {
    tora: ['受付を確認したよ！ いま、登録の返事を待ってるよ。', 'I checked: the request is in! Now I’m waiting for the next update.', '我确认过啦，请求已受理！现在正等下一条回复。', '접수된 걸 확인했어! 지금은 다음 소식을 기다리고 있어.', '¡He comprobado que recibieron la solicitud! Ahora espero la próxima respuesta.', 'تأكدت من استلام الطلب! أنتظر الآن التحديث التالي.'],
    mugi: ['依頼が届いたことを確かめたよ。次のお知らせを待っているね。', 'I made sure your request arrived. I’m waiting for the next update.', '我确认请求已经收到了。现在正等下一条消息哦。', '요청이 도착한 걸 확인했어. 다음 소식을 기다리고 있을게.', 'Me he asegurado de que llegó tu solicitud. Ahora espero la próxima noticia.', 'تحققت من وصول طلبك. أنتظر الخبر التالي.'],
    sora: ['受付済みだと確認できたよ。いまは登録担当からの返事を待っているところだよ。', 'I verified that the request was received. I’m waiting for the registration agent’s reply.', '我核实过了，请求已受理。目前我在等注册代理的回复。', '접수됐다는 걸 확인했어. 지금은 등록 담당의 답변을 기다리고 있어.', 'He verificado que se recibió la solicitud. Ahora espero la respuesta del agente de registro.', 'تحققت من استلام الطلب. أنتظر الآن رد وكيل التسجيل.'],
  },
  needs_user: {
    tora: ['ここはきみの出番！ 登録を続けるには本人の確認が必要だよ。', 'Your turn! This registration needs your confirmation to continue.', '轮到你啦！需要你本人确认才能继续注册。', '이제 네 차례야! 등록을 계속하려면 본인 확인이 필요해.', '¡Te toca! El registro necesita tu confirmación para continuar.', 'حان دورك! يحتاج التسجيل إلى تأكيدك للمتابعة.'],
    mugi: ['ここは、あなたに確認してもらうところだよ。', 'This part needs your own confirmation.', '这一步需要你亲自确认哦。', '여기는 네가 직접 확인해 주면 돼.', 'Esta parte necesita tu confirmación personal.', 'تحتاج هذه الخطوة إلى تأكيدك بنفسك.'],
    sora: ['次の手順は本人による確認だよ。', 'The next step is your personal confirmation.', '下一步需要本人确认。', '다음 단계는 본인 확인이야.', 'El siguiente paso es tu confirmación personal.', 'الخطوة التالية تتطلب تأكيدك الشخصي.'],
  },
  completed: {
    tora: ['やった！ 登録担当から完了の知らせが届いたよ。', 'Great! The registration agent has reported completion.', '太好了！注册代理发来了完成通知。', '좋아! 등록 담당에게서 완료 소식이 왔어.', '¡Bien! El agente de registro ha comunicado que terminó.', 'رائع! وصل إشعار بإتمام العملية من وكيل التسجيل.'],
    mugi: ['登録担当から、終わったよって知らせが来たよ。', 'The registration agent sent us a note saying it’s done.', '注册代理捎来消息，说已经完成了哦。', '등록 담당이 끝났다고 알려 줬어.', 'El agente de registro nos ha avisado de que terminó.', 'أرسل وكيل التسجيل خبرًا بأنه انتهى.'],
    sora: ['登録担当からの完了報告を確認したよ。', 'I’ve received the registration agent’s completion report.', '我已收到注册代理的完成报告。', '등록 담당의 완료 보고를 확인했어.', 'He recibido el informe de finalización del agente de registro.', 'تلقيت تقرير الإتمام من وكيل التسجيل.'],
  },
  failed: {
    tora: ['今回は登録が完了しなかったよ。', 'This registration didn’t finish this time.', '这次注册没能完成。', '이번에는 등록을 마치지 못했어.', 'Esta vez el registro no se completó.', 'لم يكتمل التسجيل هذه المرة.'],
    mugi: ['今回は登録を完了できなかったみたい。', 'It looks like this registration couldn’t be completed.', '看来这次没能完成注册。', '이번에는 등록을 마치지 못한 것 같아.', 'Parece que esta vez no se pudo completar el registro.', 'يبدو أنه تعذّر إكمال التسجيل هذه المرة.'],
    sora: ['登録担当から、完了できなかったと報告が届いたよ。', 'The registration agent reported it could not complete the registration.', '注册代理报告未能完成注册。', '등록 담당이 등록을 완료하지 못했다고 보고했어.', 'El agente de registro ha informado de que no pudo completar el registro.', 'أفاد وكيل التسجيل بأنه تعذّر عليه إكمال التسجيل.'],
  },
  unknown: {
    tora: ['結果はまだ分からないよ。同じ依頼の状況を見てみよう。', 'No result yet. Let’s check this same request.', '结果还不清楚，看看原请求的状态吧。', '아직 결과를 몰라. 같은 요청의 상태를 살펴보자.', 'Aún no hay resultado. Veamos cómo va la misma solicitud.', 'النتيجة غير معروفة بعد. لنتحقق من حالة الطلب نفسه.'],
    mugi: ['まだ結果を確認できていないよ。同じ依頼を見てみようね。', 'I haven’t been able to confirm a result yet. Let’s look at this same request.', '还没能确认结果。我们再看看原请求吧。', '아직 결과를 확인하지 못했어. 같은 요청을 살펴보자.', 'Aún no he podido confirmar el resultado. Revisemos la misma solicitud.', 'لم أتمكن بعد من تأكيد النتيجة. لنراجع الطلب نفسه.'],
    sora: ['結果は未確認だね。同じ登録の状況を確かめよう。', 'The outcome is unconfirmed. Let’s check the status of the original registration.', '结果尚未确认。我们查一下原注册请求的状态吧。', '결과는 아직 확인되지 않았어. 원래 등록의 상태를 확인하자.', 'El resultado sigue sin confirmar. Comprobemos el registro original.', 'النتيجة غير مؤكدة. لنتحقق من حالة التسجيل الأصلي.'],
  },
  connected: {
    tora: ['もう登録済みだよ！ 保存した接続でAgentを使おう。', 'You’re already registered! Open the Agent with your saved connection.', '已经注册过啦！用保存的连接打开 Agent 吧。', '이미 등록돼 있어! 저장한 연결로 Agent를 열자.', '¡Ya tienes un registro! Abre el Agente con tu conexión guardada.', 'أنت مسجّل بالفعل! افتح الوكيل باستخدام اتصالك المحفوظ.'],
    mugi: ['登録は済んでいるよ。保存した接続でAgentを開けるよ。', 'You’re already registered. You can open the Agent with your saved connection.', '你已经注册过了，可以用保存的连接打开 Agent 哦。', '등록은 끝났어. 저장한 연결로 Agent를 열 수 있어.', 'Ya tienes el registro. Puedes abrir el Agente con tu conexión guardada.', 'أنت مسجّل بالفعل. يمكنك فتح الوكيل باتصالك المحفوظ.'],
    sora: ['登録済みの接続を確認したよ。この接続でAgentを使えるね。', 'I found your registered connection. You can use it to open the Agent.', '已确认现有的注册连接，可以通过它打开 Agent。', '등록된 연결을 확인했어. 이 연결로 Agent를 열 수 있어.', 'He comprobado la conexión registrada. Puedes usarla para abrir el Agente.', 'تحققت من الاتصال المسجّل. يمكنك استخدامه لفتح الوكيل.'],
  },
  unavailable: {
    tora: ['いまは登録状況が分からないよ。もう一度確かめてみよう！', 'I can’t see the registration status right now. Let’s check again!', '现在还查不到注册状态。我们再试试吧！', '지금은 등록 상태를 알 수 없어. 다시 확인해 보자!', 'Ahora no puedo ver el estado del registro. ¡Comprobémoslo otra vez!', 'لا أستطيع معرفة حالة التسجيل الآن. فلنحاول مجددًا!'],
    mugi: ['いまは登録の状況を確認できていないよ。少し待って見てみようね。', 'I can’t check the registration status right now. Let’s try again in a moment.', '现在还查不到注册状态。过一会儿再看看吧。', '지금은 등록 상태를 확인할 수 없어. 잠시 후에 다시 보자.', 'Ahora no puedo comprobar el estado del registro. Volvamos a intentarlo en un momento.', 'لا أستطيع التحقق من حالة التسجيل الآن. لنحاول بعد قليل.'],
    sora: ['登録状況は未確認だよ。再読み込みして確かめよう。', 'The registration status is unconfirmed. Reload to check it.', '注册状态尚未确认。请重新加载以检查。', '등록 상태는 아직 확인되지 않았어. 새로고침해서 확인하자.', 'El estado del registro sigue sin confirmar. Recarga la página para comprobarlo.', 'لم تتأكد حالة التسجيل. أعد التحميل للتحقق منها.'],
  },
  cooldown: {
    tora: ['いまは登録先が混んでいるよ。少し待とう！', 'The registration service is busy. Let’s give it a moment!', '注册服务现在很忙。稍等一下吧！', '지금 등록처가 붐벼. 조금만 기다리자!', 'El servicio de registro está ocupado. ¡Esperemos un poco!', 'خدمة التسجيل مشغولة الآن. لننتظر قليلًا!'],
    mugi: ['登録先が混んでいるみたい。少し待ってみようね。', 'The registration service seems busy. Let’s give it a little time.', '注册服务似乎很忙，我们稍微等一等吧。', '등록처가 붐비는 것 같아. 잠시 기다려 보자.', 'Parece que el servicio de registro está ocupado. Esperemos un poco.', 'يبدو أن خدمة التسجيل مشغولة. لننتظر قليلًا.'],
    sora: ['いまは登録先の受付が混み合っているよ。', 'The registration service is currently busy.', '注册服务目前受理繁忙。', '지금은 등록처의 접수가 붐비고 있어.', 'El servicio de registro está ocupado en este momento.', 'خدمة التسجيل مشغولة في الوقت الحالي.'],
  },
} satisfies Record<RegistrationCompanionStage, Record<NoahCharacterId, Dialogue>>;

const moods = {
  missing: 'idle', ready: 'ready', manualMissing: 'idle', manualReady: 'ready',
  sending: 'working', checking: 'idle', running: 'working', needs_user: 'idle',
  completed: 'celebrate', failed: 'idle', unknown: 'idle', connected: 'ready', cooldown: 'idle', unavailable: 'idle',
} as const satisfies Record<RegistrationCompanionStage, 'idle' | 'working' | 'ready' | 'celebrate'>;

export function registrationCompanionLine(character: NoahCharacterId, stage: RegistrationCompanionStage) {
  return { source: lines[stage][character][0], mood: moods[stage] };
}

export const NOAH_COMPANION_REGISTRATION_MESSAGES: Record<string, readonly [string, string, string, string, string]> =
  Object.fromEntries(Object.values(lines).flatMap(group => Object.values(group).map(([ja, ...translations]) => [ja, translations])));
