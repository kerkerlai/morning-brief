import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';
import {
  GeminiBriefOutputSchema,
  NewsCategorySchema,
  type GeminiBriefOutput,
} from '../../src/types/news.ts';
import type { VerifiedCandidate } from './rss-fetcher.ts';
import { getTaipeiEditionInfo } from './time-tw.ts';

export const DEFAULT_GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
] as const;

export function getGeminiModelCandidates(): string[] {
  const override = process.env.GEMINI_MODEL?.trim();
  if (!override) return [...DEFAULT_GEMINI_MODELS];
  return [override, ...DEFAULT_GEMINI_MODELS.filter((m) => m !== override)];
}

const CATEGORY_ENUM = [...NewsCategorySchema.options];

const STORY_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    category: {
      type: Type.STRING,
      enum: CATEGORY_ENUM,
      description: '新聞分類標籤，必須從列舉中擇一。',
    },
    title: {
      type: Type.STRING,
      description: '精準克制的繁體中文晨報標題（14至34字，勿標題黨）。',
    },
    summaryBullets: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      minItems: '2',
      maxItems: '3',
      description: '2至3條精煉繁體中文重點摘要，每條包含關鍵事實、數據或影響。',
    },
    context: {
      type: Type.STRING,
      description: '「背景脈絡」80至220字繁體中文說明，交代事件前因後果、結構意義或後續觀察點。',
    },
    sourceRefIds: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      minItems: '1',
      maxItems: '4',
      description:
        '僅填入對應候選新聞清單中的 refId（例如 TW-001、GL-005），嚴禁輸出任何網址；同一事件優先並列2至3家不同媒體的 refId。',
    },
  },
  required: ['category', 'title', 'summaryBullets', 'context', 'sourceRefIds'],
};

const BRIEF_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    taiwan: {
      type: Type.ARRAY,
      items: STORY_RESPONSE_SCHEMA,
      minItems: '5',
      maxItems: '5',
      description: '精選 5 則台灣重點新聞（按重要性排序）。',
    },
    world: {
      type: Type.ARRAY,
      items: STORY_RESPONSE_SCHEMA,
      minItems: '5',
      maxItems: '5',
      description: '精選 5 則世界重點新聞（按重要性排序，不與台灣區重複）。',
    },
  },
  required: ['taiwan', 'world'],
};

function formatCandidatesForPrompt(candidates: VerifiedCandidate[]): string {
  return candidates
    .map((c) => {
      const snippetPart = c.snippet ? ` | 摘要: ${c.snippet}` : '';
      return `[${c.refId}] (${c.outletName}/${c.topic} | ${c.publishedAt}) ${c.title}${snippetPart}`;
    })
    .join('\n');
}

export async function curateBriefWithGemini(
  candidates: VerifiedCandidate[],
  apiKey: string,
  model: string = DEFAULT_GEMINI_MODELS[0],
): Promise<GeminiBriefOutput> {
  const ai = new GoogleGenAI({ apiKey });
  const { editionLabel } = getTaipeiEditionInfo(new Date());

  const twCandidates = candidates.filter((c) => c.region === 'taiwan').slice(0, 75);
  const glCandidates = candidates.filter((c) => c.region === 'world').slice(0, 75);

  const systemInstruction = `你是台灣質感晨報《早安三分鐘》的資深總編輯，負責為通勤讀者精選每日「台灣 5 則 + 世界 5 則」最重要新聞。

編輯準則：
1. 選題方向：綜合時事為主，微偏財經、產業與科技趨勢；嚴格過濾娛樂八卦、明星緋聞、業配軟文、單純商品促銷與無實質政策進展的政治口水。
2. 跨媒體聚類與查證（極重要）：請先辨識不同媒體對同一事件的報導，優先挑選「2至3家不同媒體同時報導」的重大新聞，並把該事件所有不同媒體的 refId 一起放入 sourceRefIds（每則 1 至 4 個 refId，優先收錄不同媒體名稱）。
3. 絕對防幻覺規則：
   - 嚴禁編造任何網址、數據、人名或未在候選資料中出現的事實。
   - 你只能回傳候選清單中「逐字完全一致」的 refId 到 sourceRefIds。
   - 所有新聞皆以道地台灣繁體中文撰寫（使用台灣慣用語如半導體、人工智慧、通膨、聯準會、歐盟、晶片、記憶體等）。
4. 台灣 5 則優先從 TW-* 候選挑選（聚焦台灣政經、政策、金融、科技供應鏈與重要民生）；世界 5 則優先從 GL-* 候選挑選（聚焦全球經濟、央行利率、AI 與科技巨頭、重大地緣政治與能源氣候）；兩區不可重複同一事件。
5. 寫作風格：像精品編輯晨報般冷靜、清晰、高資訊密度。
   - title：14 至 34 字，直指核心事實與影響，拒絕驚嘆號與農場標題。
   - summaryBullets：2 至 3 條列，每條 28 至 95 字，給出具體事實、數字或政策內容，不重複標題。
   - context（背景脈絡）：90 至 240 字，補充事件來龍去脈、為何值得關注，以及後續觀察指標。`;

  const userPrompt = `今天是台灣時間 ${editionLabel}。請從以下已通過白名單與 HTTP 200 驗證的候選新聞池中，精選並聚類出「台灣 5 則」與「世界 5 則」晨報內容。

=== 台灣新聞候選池 (TW-*) ===
${formatCandidatesForPrompt(twCandidates)}

=== 世界新聞候選池 (GL-*) ===
${formatCandidatesForPrompt(glCandidates)}

請嚴格遵守 JSON Schema 輸出，且每個 sourceRefIds 元素都必須逐字存在於上述候選池的 [refId] 中。`;

  const response = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.LOW,
      },
      responseMimeType: 'application/json',
      responseSchema: BRIEF_RESPONSE_SCHEMA,
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error(`Gemini API (${model}) returned empty response text`);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch (err) {
    throw new Error(`Failed to parse Gemini JSON output (${model}): ${(err as Error).message}`);
  }

  return GeminiBriefOutputSchema.parse(parsedJson);
}
