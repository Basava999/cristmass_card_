import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/security";

const ReqSchema = z.object({
  occasion: z.string().default("christmas_wish"),
  tone: z.enum(["funny", "emotional", "formal", "magical"]).default("magical"),
  language: z.enum(["English", "Hindi", "Kannada", "Tamil", "Telugu"]).default("English"),
  recipientName: z.string().max(60).optional().default("Friend"),
  senderName: z.string().max(60).optional().default("SantaLive Friend"),
});

const TEMPLATES: Record<string, Record<string, string>> = {
  English: {
    funny: "Ho ho hold onto your cocoa, {recipient}! Santa checked his list twice and put you right at the top. Come celebrate with questionable dancing and festive snacks! — {sender}",
    emotional: "Dearest {recipient}, no matter how busy the year was, you made every moment brighter. Wishing you peace, warmth, and endless love this season. — {sender}",
    formal: "Warmest seasonal greetings to {recipient}. We cordially invite you to share an evening of festive cheer, joy, and celebration together. — {sender}",
    magical: "Step into our snowy wonderland, {recipient}! Under the moonlit sleigh and glowing pine, a special holiday wish is waiting just for you. — {sender}",
  },
  Hindi: {
    funny: "{recipient}, सांता ने आपकी लिस्ट दो बार चेक की और आपको सबसे प्यारे दोस्तों में रखा है! गरमागरम कोको और ढेर सारी मस्ती के लिए तैयार हो जाइए। — {sender}",
    emotional: "प्रिय {recipient}, यह क्रिसमस आपके जीवन में सुकून, मुस्कान और अपनों का ढेर सारा प्यार लेकर आए। हमेशा खुश रहें। — {sender}",
    formal: "{recipient} को क्रिसमस एवं नववर्ष की हार्दिक शुभकामनाएँ। इस पावन अवसर पर आपके सुख, स्वास्थ्य और समृद्धि की कामना करते हैं। — {sender}",
    magical: "चाँदनी रात और बर्फीले गाँव के बीच, सांता आपके लिए एक जादुई संदेश लेकर आए हैं। खुशियों के इस उत्सव में आपका स्वागत है, {recipient}! — {sender}",
  },
  Kannada: {
    funny: "ಹೇ {recipient}, ಸಾಂಟಾ ನಿಮ್ಮ ಹೆಸರನ್ನು ಗುಡ್ ಲಿಸ್ಟ್‌ನಲ್ಲಿ ಮೊದಲ ಸ್ಥಾನದಲ್ಲಿ ಬರೆದಿದ್ದಾರೆ! ಬಿಸಿ ಕಾಫಿ ಮತ್ತು ಹಬ್ಬದ ಸಂಭ್ರಮಕ್ಕೆ ರೆಡಿಯಾಗಿ! — {sender}",
    emotional: "ಪ್ರೀತಿಯ {recipient}, ಈ ಕ್ರಿಸ್ಮಸ್ ನಿಮ್ಮ ಮನೆಯಲ್ಲಿ ಶಾಂತಿ, ನಗು ಮತ್ತು ಪ್ರೀತಿಯ ಬೆಳಕನ್ನು ತರಲಿ ಎಂದು ಹೃದಯಪೂರ್ವಕವಾಗಿ ಹಾರೈಸುತ್ತೇವೆ. — {sender}",
    formal: "ಆತ್ಮೀಯ {recipient} ಅವರಿಗೆ ಕ್ರಿಸ್ಮಸ್ ಮತ್ತು ಹೊಸ ವರ್ಷದ ಹಾರ್ದಿಕ ಶುಭಾಶಯಗಳು. ನಿಮ್ಮ ಕುಟುಂಬಕ್ಕೆ ಸುಖ-ಸಮೃದ್ಧಿ ದೊರೆಯಲಿ. — {sender}",
    magical: "ಬೆಳದಿಂಗಳ ಆಕಾಶದ ಕೆಳಗೆ, ಸಾಂಟಾ ನಿಮಗಾಗಿ ಒಂದು ಮ್ಯಾಜಿಕ್ ಶುಭಾಶಯ ತಂದಿದ್ದಾರೆ. ಹಬ್ಬದ ಸಡಗರದಲ್ಲಿ ಭಾಗಿಯಾಗಿ, {recipient}! — {sender}",
  },
  Tamil: {
    funny: "{recipient}, சாண்டா உங்க பெயரை நல்லவர்கள் லிஸ்டில் முதலில் எழுதியிருக்கிறார்! கேக் மற்றும் கொண்டாட்டத்திற்கு தயாராகுங்கள்! — {sender}",
    emotional: "அன்புள்ள {recipient}, இந்த கிறிஸ்துமஸ் உங்கள் வாழ்வில் அமைதியையும், மகிழ்ச்சியையும், அன்பையும் கொண்டு வரட்டும். — {sender}",
    formal: "{recipient} அவர்களுக்கு இனிய கிறிஸ்துமஸ் மற்றும் புத்தாண்டு நல்வாழ்த்துக்கள். உங்கள் இல்லத்தில் நலம் பெருகட்டும். — {sender}",
    magical: "நிலவொளி இரவில் சாண்டா உங்களுக்காக ஒரு அழகான வாழ்த்துச் செய்தியைக் கொண்டு வந்திருக்கிறார், {recipient}! — {sender}",
  },
  Telugu: {
    funny: "హే {recipient}, శాంటా మీ పేరును బెస్ట్ ఫ్రెండ్స్ లిస్ట్‌లో టాప్‌లో రాశారు! కేక్ మరియు సెలబ్రేషన్‌కి రెడీగా ఉండండి! — {sender}",
    emotional: "ప్రియమైన {recipient}, ఈ క్రిస్మస్ మీ జీవితంలో ఆనందం, శాంతి మరియు ప్రేమను నింపాలని మనస్ఫూర్తిగా కోరుకుంటున్నాము. — {sender}",
    formal: "{recipient} గారికి క్రిస్మస్ మరియు నూతన సంవత్సర శుభాకాంక్షలు. మీ కుటుంబానికి శుభం కలగాలని ఆశిస్తున్నాము. — {sender}",
    magical: "వెన్నెల రాత్రిలో శాంటా మీ కోసం ఒక మధురమైన సందేశాన్ని తీసుకువచ్చారు, {recipient}! — {sender}",
  },
};

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`ai:${ip}`, 25, 60_000)) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }
  try {
    const parsed = ReqSchema.parse(await req.json());
    const apiUrl = process.env.LLM_API_URL;
    const apiKey = process.env.LLM_API_KEY;

    if (apiUrl && apiKey) {
      try {
        const res = await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: process.env.LLM_MODEL || "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content:
                  "Write one warm holiday card message under 260 characters in the requested language and tone. Return plain text only.",
              },
              {
                role: "user",
                content: `Occasion: ${parsed.occasion}, Tone: ${parsed.tone}, Language: ${parsed.language}, To: ${parsed.recipientName}, From: ${parsed.senderName}`,
              },
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const text = data?.choices?.[0]?.message?.content;
          if (typeof text === "string" && text.trim()) {
            return NextResponse.json({ message: text.trim().slice(0, 450), source: "llm" });
          }
        }
      } catch {
        /* fallback cleanly */
      }
    }

    const langPack = TEMPLATES[parsed.language] || TEMPLATES.English;
    const raw = langPack[parsed.tone] || langPack.magical;
    const message = raw
      .replaceAll("{recipient}", parsed.recipientName || "Friend")
      .replaceAll("{sender}", parsed.senderName || "Us");

    return NextResponse.json({ message, source: "curated" });
  } catch {
    return NextResponse.json({ error: "Invalid AI writer request" }, { status: 400 });
  }
}
