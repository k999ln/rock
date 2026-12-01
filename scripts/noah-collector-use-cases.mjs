// Search public distribution metadata in the original language. A search hit alone is not evidence of a capability.
import { NOAH_USE_CASE_LABELS } from '../lib/noah-collection.ts';

export const NOAH_USE_CASES = {
  creative: {
    label: NOAH_USE_CASE_LABELS.creative,
    github: ['nsfw roleplay', 'R18 チャット', '成人 角色扮演', '성인 챗봇', 'chatbot adultos', 'chatbot adulto', 'chatbot adulte', 'erotik chatbot'],
    npm: ['keywords:roleplay', 'keywords:nsfw', 'keywords:character-ai'],
  },
  bids: {
    label: NOAH_USE_CASE_LABELS.bids,
    github: ['"submit proposals" upwork', '案件 応募', '投标 智能', '입찰 AI', 'licitación asistente', 'licitação IA', 'appel offres assistant', 'ausschreibung KI', 'freelancer bid'],
    npm: ['keywords:upwork', 'keywords:tender', 'keywords:rfp'],
  },
  listings: {
    label: NOAH_USE_CASE_LABELS.listings,
    github: ['etsy mcp', '商品 出品 AI', '商品 上架 智能', '상품 등록 AI', 'publicar productos IA', 'publicar produtos IA', 'publier produits IA', 'produkte einstellen KI', '"product listing" agent'],
    npm: ['keywords:print-on-demand', 'keywords:etsy', 'keywords:shopify-mcp', 'keywords:woocommerce'],
  },
};

const agent = /\b(?:ai|ia|ki|llm|mcp|agents?|agentes?|agentic|chatbots?|bots?|assistant\w*|asistente|assistente|assistent|assistenz\w*|copilot|workflow|automat\w*|gpt|agenten)\b|エージェント|アシスタント|チャットボット|自動化|智能[体體]?|助手|机器人|機器人|챗봇|에이전트|어시스턴트|자동화/iu;
const adult = /\b(?:nsfw|r\s?18|18\s?plus|adult[oes]?s?|eroti\w*)\b|18\s?\+|成人|성인|청불/iu;
const fiction = /\b(?:role\s?play\w*|chat(?:bot|s|ting)?|characters?|companion\w*|fiction|story|stories|novel\w*|narrativ\w*|personaj\w*|personag\w*|romanc\w*|rollenspiel\w*)\b|物語|小説|創作|チャット|会話|キャラクター|角色|聊天|小说|小說|소설|캐릭터|역할극|채팅|챗봇/iu;
const bidContext = /\b(?:upwork|freelancer\w*|fiver{1,2}|rfps?|tenders?|contract work|licita\w*|appel.s? d.?offres?|ausschreibung\w*)\b|案件|受注|入札|投标|投標|招标|招標|竞标|接单|接案|입찰|수주|프리랜서/iu;
const englishBid = /\b(?:submit(?:s|ted|ting)?|send(?:s|ing)?|plac(?:e[sd]?|ing)|fil(?:e[sd]?|ing))\s+(?:(?:tailored|custom|personalized|your|job|a|the|freelance|upwork|project)\s+){0,3}(?:bids?|proposals?|applications?)\b|\b(?:auto\s?appl(?:y|ies)|appl(?:y|ies|ying)\s+(?:for|to)|bid(?:s|ding)?\s+on)\s+(?:\w+\s+){0,3}(?:jobs?|projects?|contracts?|gigs?)\b|\b(?:bid|proposal|application)\s+submission\b/iu;
const internationalBid = /案件.{0,8}(?:応募|申込)|(?:応募|入札|提案書).{0,7}(?:送信|提出|自動応募)|(?:提交|发送|遞交|送出).{0,7}(?:投标|投標|标书|標書|提案)|自动(?:投标|接单)|자동.{0,4}입찰|(?:입찰|제안서).{0,6}(?:제출|전송)|(?:envi\w*|present\w*|soumet\w*|depos\w*) (?:\w+ ){0,2}(?:ofertas?|propuestas?|propostas?|offres?|candidatur\w*)\b|(?:angebote?|bewerbungen?) (?:\w+ ){0,2}(?:einreich\w*|absend\w*|send\w*)/iu;
const negativeBid = /\b(?:cannot|can.t|never|does not|do not|without|won.t|before|manual(?:ly)?|you (?:can|must)) (?:\w+ ){0,2}(?:submit\w*|send\w*|appl\w*|bid\w*|plac\w*)\b|(?:submit\w*|send\w*|appl\w*) (?:\w+ ){0,3}manually|送信しない|提出しない|不提交|제출하지 않/iu;
const listingContext = /\b(?:shopify|etsy|woocommerce|ebay|prestashop|allegro|printify|printful|shopee|mercado libre|mercado livre|marketplace|ecommerce|storefront|seller central|e commerce|boutique|loja|tienda|shop|handel)\b|出品|店舗|電商|电商|上架|쇼핑몰|판매자/iu;
const englishListing = /\b(?:creat(?:e[sd]?|ing)|add(?:s|ed|ing)?|publish(?:es|ed|ing)?|post(?:s|ed|ing)?|upload(?:s|ed|ing)?)\s+(?:(?:new|a|digital|your|etsy|shopify|multiple|ebay|store|woocommerce|product)\s+){0,3}(?:products?|listings?|offers?)\b(?!\s+(?:listings?|descriptions?|cop(?:y|ies)|image|photograph|template|idea|title|research|keyword|seo|report|optimization|generator|mockup))|\b(?:product create|list (?:digital )?products? for sale)\b/iu;
const internationalListing = /(?:商品.{0,6}(?:を出品|を登録|を掲載|一括出品)|自動出品)|(?:上架|刊登|发布|發佈).{0,6}(?:商品|产品|產品)|商品.{0,6}(?:上架|刊登)|상품.{0,5}(?:등록|게시)|(?:public\w*|cadastr\w*|creer|ajout\w*|mettre en vente)\s+(?:\w+\s+){0,2}(?:produits?|productos?|produtos?)\b|produkte?\s+(?:\w+\s+){0,2}(?:einstell\w*|veroffentlich\w*|anleg\w*)/iu;
const negativeListing = /\b(?:read only|cannot|does not|never|won.t|without) (?:\w+\s+){0,2}(?:publish|create|list|post|write)\b|\bread only\b|(?:publish|post|create|list) (?:\w+ ){0,3}manually|draft listings? (?:only|for you)|出品しない|不上架|등록하지 않/iu;
const catalogCreation = /\bcreat(?:e[sd]?|ing) and manage (?:designs?, )?(?:products?|listings?)\b/iu;
const unavailable = /\b(?:not (?:yet )?(?:implemented|supported|available)|not supported|coming soon|roadmap only|planned feature|simulation only)\b|未実装|未対応|未实现|미구현/iu;
const resource = /\b(?:list of|curated (?:list|collection)|dataset|benchmark|job board|hiring now)\b|データセット|数据集|資料集|데이터셋/iu;
const negativeAdult = /(?:moderation (?:bot|tool|agent)|detect\w* (?:explicit |adult |unsafe )?nsfw|moderates? (?:adult|nsfw))|\b(?:non nsfw|no nsfw|sfw only|anti nsfw|nsfw (?:detection|detector|filter|classifier|moderation))\b/iu;

export function matchesUseCase(category, name, description, tags) {
  if (typeof description !== 'string' || !description.trim() || /^(@[^/]+\/)?awesome[-_]/iu.test(name)) return false;
  const normalize = value => value.normalize('NFKC').replace(/([a-z])([A-Z])/gu, '$1 $2')
    .replace(/\p{Script=Latin}+/gu, word => word.normalize('NFD').replace(/\p{M}+/gu, '')).replace(/[-_]/gu, ' ');
  const feature = normalize(name + ' ' + description);
  const content = feature + ' ' + normalize(Array.isArray(tags) ? tags.filter(tag => typeof tag === 'string').join(' ') : '');
  if (resource.test(feature) || unavailable.test(feature) || !agent.test(content)) return false;
  if (category === 'creative') return adult.test(content) && fiction.test(content) && !negativeAdult.test(content);
  if (category === 'bids') return bidContext.test(content) && !negativeBid.test(feature) && (englishBid.test(feature) || internationalBid.test(feature));
  return category === 'listings' && (listingContext.test(content) || /\bprint on demand\b/iu.test(content)) && !negativeListing.test(feature)
    && (englishListing.test(feature) || internationalListing.test(feature) || catalogCreation.test(feature));
}

export function listingUseCase(id) {
  const match = /^(?:github|npm)-focus:(creative|bids|listings):/u.exec(id);
  return match?.[1];
}
