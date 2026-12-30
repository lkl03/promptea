import { hasLocale } from "../dictionaries";
import JsonLd from "@/components/seo/JsonLd";
import { registryPageGraph } from "@/lib/seo/pageGraphs";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/metadata";
import { pick, toLang } from "@/lib/domain";
import ResourceHero from "@/components/prompts/ResourceHero";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const l = toLang(lang);
  return pageMetadata({
    lang: l,
    path: `/${l}/privacy`,
    title: pick(l, { es: "Política de privacidad", en: "Privacy policy", pt: "Política de privacidade", zh: "隐私政策" }),
    description:
      pick(l, {
        es: "Qué recolecta Promptea (metadatos del análisis, no el texto de tus prompts), qué no recolecta, cómo funciona el dictado por voz y el feedback.",
        en: "What Promptea collects (analysis metadata, not your prompt text), what it does not, and how voice dictation and feedback are handled.",
        pt: "O que o Promptea coleta (metadados da análise, não o texto do seu prompt), o que não coleta e como trata o ditado por voz e o feedback.",
        zh: "Promptea收集哪些数据（分析元数据，而非您的提示词文本）、不收集哪些数据，以及如何处理语音输入和反馈。",
      }),
  });
}

export default async function PrivacyPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();


  return (
    <main className="rs-page" data-width="narrow">
      <JsonLd data={registryPageGraph(lang, `/${lang}/privacy`, {})} />
      <ResourceHero
        lang={lang}
        crumbs={[{ label: pick(lang, { es: "Privacidad", en: "Privacy", pt: "Privacidade", zh: "隐私" }) }]}
        title={pick(lang, { es: "Política de Privacidad", en: "Privacy Policy", pt: "Política de privacidade", zh: "隐私政策" })}
        lede={pick(lang, {
          es: "Promptea analiza prompts. La telemetría está pensada para ser respetuosa con la privacidad: por defecto no guardamos el texto crudo de tus prompts.",
          en: "Promptea analyzes prompts. Telemetry is designed to be privacy-friendly: by default we do not store your raw prompt text.",
          pt: "O Promptea analisa prompts. A telemetria foi pensada para respeitar a privacidade: por padrão, não guardamos o texto bruto do seu prompt.",
          zh: "Promptea用于分析提示词。我们的遥测以保护隐私为设计原则：默认情况下，我们不会存储您的提示词原文。",
        })}
      />

      <article className="surface surface-dense rs-prose rs-legal rs-after-hero" data-reveal="" data-bubbles-keepout="">
        <h2>{pick(lang, { es: "Qué recolectamos", en: "What we collect", pt: "O que coletamos", zh: "我们收集的数据" })}</h2>
        <ul>
          <li>{pick(lang, {
            es: "Identificador de sesión seudónimo.",
            en: "Pseudonymous session identifier.",
            pt: "Identificador de sessão pseudônimo.",
            zh: "假名化的会话标识符。",
          })}</li>
          <li>
            {pick(lang, {
              es: "Metadatos del análisis: score, confianza, modelo target, idioma, tipo de tarea.",
              en: "Analysis metadata: score, confidence, target model, language, task type.",
              pt: "Metadados da análise: pontuação, confiança, modelo de destino, idioma, tipo de tarefa.",
              zh: "分析元数据：评分、置信度、目标模型、语言、任务类型。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "IDs de findings/recommendations (ej: “missing_context”, “add_goal”).",
              en: "Finding/recommendation IDs (e.g. “missing_context”, “add_goal”).",
              pt: "IDs de achados/recomendações (ex.: “missing_context”, “add_goal”).",
              zh: "问题和建议的ID（例如“missing_context”“add_goal”）。",
            })}
          </li>
          <li>{pick(lang, {
            es: "Feedback opcional (útil: sí/no).",
            en: "Optional feedback (helpful: yes/no).",
            pt: "Feedback opcional (útil: sim/não).",
            zh: "可选的反馈（是否有帮助：是/否）。",
          })}</li>
          <li>{pick(lang, {
            es: "Timestamps técnicos para retención/analytics.",
            en: "Technical timestamps for retention/analytics.",
            pt: "Carimbos de data e hora técnicos para retenção/análise.",
            zh: "用于数据保留和统计分析的技术时间戳。",
          })}</li>
        </ul>

        <h2>{pick(lang, { es: "Qué NO recolectamos", en: "What we do NOT collect", pt: "O que NÃO coletamos", zh: "我们不收集的数据" })}</h2>
        <ul>
          <li>
            {pick(lang, {
              es: "No guardamos el prompt completo en telemetría por defecto.",
              en: "We do not store the full prompt text in telemetry by default.",
              pt: "Por padrão, não guardamos o texto completo do prompt na telemetria.",
              zh: "默认情况下，我们不会在遥测中存储完整的提示词文本。",
            })}
          </li>
          <li>{pick(lang, {
            es: "No vendemos datos personales.",
            en: "We do not sell personal data.",
            pt: "Não vendemos dados pessoais.",
            zh: "我们不出售个人数据。",
          })}</li>
        </ul>

        {/* v1.9.0: Agent-Ready stores an audit; say what, for how long and who can read it. */}
        <h2>{pick(lang, { es: "Auditorías Agent-Ready", en: "Agent-Ready audits", pt: "Auditorias Agent-Ready", zh: "Agent-Ready审计" })}</h2>
        <ul>
          <li>
            {pick(lang, {
              es: "Cuando escaneás un sitio, nuestro servidor pide hasta 12 archivos públicos de ese sitio (la página, robots.txt, el sitemap y otros) y guarda el resultado durante 14 días: la dirección auditada, los hallazgos, un extracto del texto de la página, tu plan de arreglos y qué arreglos están hechos. No guardamos tu dirección IP, tu navegador ni ningún dato de cuenta. No interviene ninguna IA.",
              en: "When you scan a site, our server fetches up to 12 public files from it (the page, robots.txt, the sitemap and others) and keeps the result for 14 days: the audited address, the findings, an excerpt of the page's text, your fix plan and which fixes are done. We do not store your IP address, your browser or any account data. No AI is involved.",
              pt: "Quando você escaneia um site, o nosso servidor busca até 12 arquivos públicos dele (a página, o robots.txt, o sitemap e outros) e guarda o resultado por 14 dias: o endereço auditado, os achados, um trecho do texto da página, o seu plano de correções e quais correções estão feitas. Não guardamos o seu endereço IP, o seu navegador nem dados de conta. Nenhuma IA participa.",
              zh: "当你扫描网站时，我们的服务器会从该网站获取最多12个公开文件（页面、robots.txt、站点地图等），并将结果保存14天：被审计的地址、发现的问题、页面文字的摘录、你的修复计划以及哪些修复已完成。我们不保存你的IP地址、浏览器信息或任何账号数据。整个过程不使用AI。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "Cada auditoría tiene una dirección privada imposible de adivinar. Quien la tenga puede verla, reordenar el plan y marcar arreglos; por eso solo conviene compartirla con tu propio agente de programación, que la lee por el servidor MCP de Promptea. Para limitar el abuso guardamos un conteo diario de escaneos asociado a un hash anónimo de tu conexión (nunca la dirección IP), que se borra a los pocos días.",
              en: "Each audit has a private address that cannot be guessed. Whoever has it can view it, reorder the plan and mark fixes, so share it only with your own coding agent, which reads it through Promptea's MCP server. To limit abuse we keep a daily count of scans tied to an anonymous hash of your connection (never the IP address), deleted after a few days.",
              pt: "Cada auditoria tem um endereço privado impossível de adivinhar. Quem o tiver pode vê-la, reordenar o plano e marcar correções; por isso compartilhe só com o seu próprio agente de programação, que a lê pelo servidor MCP do Promptea. Para limitar abusos guardamos uma contagem diária de escaneamentos associada a um hash anônimo da sua conexão (nunca o endereço IP), apagada em poucos dias.",
              zh: "每次审计都有一个无法猜到的私有地址。持有该地址的人可以查看审计、调整计划顺序并标记修复，因此请只提供给你自己的编程智能体，它会通过Promptea的MCP服务器读取。为防止滥用，我们会保存与你连接的匿名哈希（绝不是IP地址）关联的每日扫描次数，几天后删除。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "Si abrís la vista en vivo de un sitio auditado, tu navegador lo carga directamente, igual que si lo visitaras.",
              en: "If you open the live preview of an audited site, your browser loads it directly, just as if you visited it.",
              pt: "Se você abrir a prévia ao vivo de um site auditado, o seu navegador o carrega diretamente, como se você o visitasse.",
              zh: "如果你打开被审计网站的实时预览，你的浏览器会直接加载该网站，就像你亲自访问一样。",
            })}
          </li>
        </ul>

        {/* v2.2.0: the MCP Lab can read a site to propose tools; say what is fetched, as whom, and that nothing is kept. */}
        <h2>{pick(lang, { es: "MCP Lab: servidor a partir de una página", en: "MCP Lab: a server from a page", pt: "MCP Lab: servidor a partir de uma página", zh: "MCP Lab：从网页生成服务器" })}</h2>
        <ul>
          <li>
            {pick(lang, {
              es: "Cuando pegás la dirección de un sitio en el MCP Lab, nuestro servidor pide hasta 16 archivos públicos de ese sitio (su robots.txt primero, la página, el sitemap, el feed, llms.txt y la descripción de su API si la publica) para proponerte herramientas. Se identifica como PrompteaMcpLab, obedece el robots.txt del sitio y no entra a páginas con login ni esquiva bloqueos. No guardamos la dirección ni lo que leímos, y no interviene ninguna IA.",
              en: "When you paste a site's address in the MCP Lab, our server fetches up to 16 public files from that site (its robots.txt first, the page, the sitemap, the feed, llms.txt and the description of its API if it publishes one) to propose tools. It identifies itself as PrompteaMcpLab, obeys the site's robots.txt and does not enter pages behind a login or work around blocks. We do not store the address or what we read, and no AI is involved.",
              pt: "Quando você cola o endereço de um site no MCP Lab, o nosso servidor busca até 16 arquivos públicos desse site (o robots.txt primeiro, a página, o sitemap, o feed, o llms.txt e a descrição da API, se o site publicar uma) para propor ferramentas. Ele se identifica como PrompteaMcpLab, obedece ao robots.txt do site e não entra em páginas com login nem contorna bloqueios. Não guardamos o endereço nem o que lemos, e nenhuma IA participa.",
              zh: "当你在MCP Lab中粘贴某个网站的地址时，我们的服务器会从该网站获取最多16个公开文件（首先是robots.txt，然后是页面、站点地图、订阅源、llms.txt，以及网站公开的API说明），用来为你推荐工具。它以PrompteaMcpLab的身份标识自己，遵守该网站的robots.txt，不进入需要登录的页面，也不绕过任何拦截。我们不保存该地址，也不保存读取到的内容，整个过程不使用AI。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "El servidor que descargás corre en tu computadora, no en Promptea: cuando lo usás, es tu equipo el que le pide las páginas al sitio, con las mismas reglas (solo ese sitio, robots.txt, sin login). Promptea no ve esos pedidos ni sus respuestas.",
              en: "The server you download runs on your computer, not on Promptea: when you use it, your machine is the one that requests pages from the site, under the same rules (that site only, robots.txt, no login). Promptea does not see those requests or their answers.",
              pt: "O servidor que você baixa roda no seu computador, não no Promptea: quando você o usa, é a sua máquina que pede as páginas ao site, com as mesmas regras (só esse site, robots.txt, sem login). O Promptea não vê esses pedidos nem as respostas.",
              zh: "你下载的服务器运行在你自己的电脑上，而不是Promptea上：使用它时，是你的设备按同样的规则（仅限该网站、遵守robots.txt、不登录）向网站请求页面。Promptea看不到这些请求及其响应。",
            })}
          </li>
        </ul>

        {/* v1.8.9: the analyzer's optional rewrite (Groq / Claude) was never described here; the Prompt flow uses Claude. */}
        <h2>{pick(lang, { es: "Funciones con IA (Claude y Groq)", en: "AI features (Claude and Groq)", pt: "Recursos com IA (Claude e Groq)", zh: "AI功能（Claude和Groq）" })}</h2>
        <ul>
          <li>
            {pick(lang, {
              es: "Cuando la IA está activa, el texto de tu prompt (en el analizador) o de tu tarea (en el Flujo de prompts) se envía a Anthropic (Claude) o a Groq solo para generar la respuesta. Promptea no guarda ese texto: el resultado vuelve a tu navegador.",
              en: "When AI is on, the text of your prompt (in the analyzer) or your task (in the Prompt flow) is sent to Anthropic (Claude) or Groq only to generate the answer. Promptea does not store that text: the result goes back to your browser.",
              pt: "Quando a IA está ativa, o texto do seu prompt (no analisador) ou da sua tarefa (no Fluxo de prompts) é enviado à Anthropic (Claude) ou ao Groq apenas para gerar a resposta. O Promptea não guarda esse texto: o resultado volta para o seu navegador.",
              zh: "启用AI时，你的提示词（在分析器中）或任务（在提示词流程中）的文本会发送给Anthropic（Claude）或Groq，仅用于生成回答。Promptea不会存储这些文本：结果会返回到你的浏览器。",
            })}
          </li>
          {/* v2.2.0: answers to the analyzer's questions, and the test of both prompts. */}
          <li>
            {pick(lang, {
              es: "Si respondés las preguntas que te hace el analizador, tus respuestas viajan junto con el prompt, al mismo proveedor y con el mismo fin, y tampoco se guardan.",
              en: "If you answer the questions the analyzer asks, your answers travel with the prompt, to the same provider and for the same purpose, and are not stored either.",
              pt: "Se você responder às perguntas que o analisador faz, as suas respostas seguem junto com o prompt, para o mesmo provedor e com a mesma finalidade, e também não são guardadas.",
              zh: "如果你回答了分析器提出的问题，你的回答会随提示词一起发送给同一家提供商，用途相同，同样不会被保存。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "«Probar los dos prompts» corre solo cuando apretás el botón: tu prompt original y el optimizado se envían a Anthropic (Claude Haiku 5.5), que responde cada uno una vez. Las dos respuestas vuelven a tu navegador; Promptea no guarda ni los prompts ni las respuestas.",
              en: "“Test both prompts” runs only when you press the button: your original prompt and the optimized one are sent to Anthropic (Claude Haiku 5.5), which answers each of them once. Both answers go back to your browser; Promptea stores neither the prompts nor the answers.",
              pt: "“Testar os dois prompts” só roda quando você aperta o botão: o seu prompt original e o otimizado são enviados à Anthropic (Claude Haiku 5.5), que responde a cada um deles uma vez. As duas respostas voltam para o seu navegador; o Promptea não guarda nem os prompts nem as respostas.",
              zh: "“测试两个提示词”只在你点击按钮时运行：原始提示词和优化后的提示词会发送给Anthropic（Claude Haiku 5.5），由它各回答一次。两个回答会返回到你的浏览器；Promptea既不保存提示词，也不保存回答。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "Para respetar el tope de uso guardamos contadores: gasto, cantidad de pedidos y tokens por mes y por día, y un conteo diario asociado a un hash anónimo de tu conexión (nunca la dirección IP), con vencimiento a los 2 días.",
              en: "To keep within the usage cap we store counters: spend, number of requests and tokens per month and per day, and a daily count tied to an anonymous hash of your connection (never the IP address), set to expire after 2 days.",
              pt: "Para respeitar o limite de uso guardamos contadores: gasto, número de pedidos e tokens por mês e por dia, e uma contagem diária associada a um hash anônimo da sua conexão (nunca o endereço IP), com vencimento em 2 dias.",
              zh: "为了遵守使用上限，我们会存储计数：每月和每天的支出、请求数和token数，以及与你连接的匿名哈希（绝不是IP地址）关联的每日次数，设定2天后过期。",
            })}
          </li>
        </ul>

        <h2>{pick(lang, { es: "Dictado por voz", en: "Voice dictation", pt: "Ditado por voz", zh: "语音输入" })}</h2>
        <ul>
          <li>
            {pick(lang, {
              es: "La grabación ocurre solo cuando vos la iniciás y podés cancelarla en cualquier momento.",
              en: "Recording happens only when you start it, and you can cancel at any time.",
              pt: "A gravação só acontece quando você a inicia, e você pode cancelar a qualquer momento.",
              zh: "只有在您主动开始时才会录音，您可以随时取消。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "El audio se envía a nuestro proveedor de transcripción (Groq) únicamente para convertirlo en texto y se descarta después: no guardamos el audio en ningún lado — ni en base de datos, ni en telemetría, ni en logs.",
              en: "Audio is sent to our transcription provider (Groq) solely to convert it into text and is discarded afterwards: we never store audio anywhere — not in our database, telemetry, or logs.",
              pt: "O áudio é enviado ao nosso provedor de transcrição (Groq) apenas para ser convertido em texto e é descartado em seguida: nunca guardamos áudio em lugar nenhum — nem no banco de dados, nem na telemetria, nem nos logs.",
              zh: "音频仅为转换成文字而发送给我们的转写服务提供商（Groq），之后即被丢弃：我们不会在任何地方存储音频，无论是数据库、遥测还是日志。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "La transcripción se devuelve a tu navegador para que la revises. No se guarda, salvo que vos decidas usarla en un análisis (donde aplican las mismas reglas que a cualquier prompt).",
              en: "The transcript is returned to your browser for review. It is not stored unless you choose to use it in an analysis (where the same rules as any prompt apply).",
              pt: "A transcrição volta para o seu navegador para revisão. Ela não é guardada, a menos que você decida usá-la em uma análise (caso em que valem as mesmas regras de qualquer prompt).",
              zh: "转写结果会返回到您的浏览器供您检查。除非您选择将其用于分析（此时适用与任何提示词相同的规则），否则不会被存储。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "En telemetría solo registramos eventos operativos tipificados (grabación iniciada, transcripción exitosa o motivo de error), nunca el contenido.",
              en: "Telemetry records only typed operational events (recording started, transcription succeeded, or a failure reason), never the content.",
              pt: "A telemetria registra apenas eventos operacionais tipados (gravação iniciada, transcrição concluída ou o motivo de uma falha), nunca o conteúdo.",
              zh: "遥测只记录预先定义类型的操作事件（开始录音、转写成功或失败原因），从不记录内容。",
            })}
          </li>
        </ul>

        <h2>{pick(lang, { es: "Feedback general de la app", en: "General app feedback", pt: "Feedback geral sobre o app", zh: "应用的一般反馈" })}</h2>
        <ul>
          <li>
            {pick(lang, {
              es: "Si enviás feedback desde el botón “Feedback”, guardamos tu mensaje junto con: categoría opcional, idioma, página/modo, versión de la app, tema visual y un hash anónimo de sesión.",
              en: "If you send feedback via the “Feedback” button, we store your message together with: optional category, language, page/mode, app version, visual theme, and an anonymous session hash.",
              pt: "Se você envia feedback pelo botão “Feedback”, guardamos sua mensagem junto com: categoria opcional, idioma, página/modo, versão do app, tema visual e um hash anônimo de sessão.",
              zh: "如果您通过“反馈”按钮发送反馈，我们会存储您的留言以及：可选的类别、语言、页面/模式、应用版本、视觉主题和一个匿名的会话哈希值。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "No guardamos tu prompt junto con el feedback, ni pedimos email ni datos de contacto.",
              en: "We do not store your prompt with the feedback, and we do not ask for email or contact details.",
              pt: "Não guardamos seu prompt junto com o feedback e não pedimos e-mail nem dados de contato.",
              zh: "我们不会把您的提示词与反馈一起存储，也不会要求您提供邮箱或其他联系方式。",
            })}
          </li>
        </ul>

        <h2>{pick(lang, {
          es: "Newsletter (Promptea Semanal)",
          en: "Newsletter (Promptea Weekly)",
          pt: "Newsletter (Promptea Weekly)",
          zh: "邮件通讯（Promptea Weekly）",
        })}</h2>
        <ul>
          <li>
            {pick(lang, {
              es: "Si te suscribís al newsletter, guardamos tu dirección de email, tu preferencia de idioma y la fecha de suscripción.",
              en: "If you subscribe to the newsletter, we store your email address, language preference, and subscription date.",
              pt: "Se você assina a newsletter, guardamos seu endereço de e-mail, o idioma escolhido e a data da inscrição.",
              zh: "如果您订阅邮件通讯，我们会存储您的邮箱地址、语言偏好和订阅日期。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "Tu email se usa exclusivamente para enviarte el newsletter semanal. No lo compartimos con terceros ni lo usamos para otros fines.",
              en: "Your email is used exclusively to send you the weekly newsletter. We do not share it with third parties or use it for other purposes.",
              pt: "Seu e-mail é usado exclusivamente para enviar a newsletter semanal. Não o compartilhamos com terceiros nem o usamos para outros fins.",
              zh: "您的邮箱仅用于向您发送每周邮件通讯。我们不会与第三方共享，也不会将其用于其他用途。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "Tu email nunca aparece en logs del servidor, en telemetría ni en analytics. Internamente almacenamos un hash criptográfico para detectar duplicados.",
              en: "Your email never appears in server logs, telemetry, or analytics. Internally we store a cryptographic hash for duplicate detection.",
              pt: "Seu e-mail nunca aparece em logs do servidor, telemetria ou analytics. Internamente guardamos um hash criptográfico para detectar duplicatas.",
              zh: "您的邮箱绝不会出现在服务器日志、遥测或统计分析中。我们在内部存储一个加密哈希值，用于检测重复订阅。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "Podés desuscribirte en cualquier momento usando el enlace incluido en cada edición del newsletter.",
              en: "You can unsubscribe at any time using the link included in every newsletter edition.",
              pt: "Você pode cancelar a inscrição a qualquer momento pelo link incluído em todas as edições da newsletter.",
              zh: "您可以随时通过每期邮件通讯中附带的链接退订。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "El envío se realiza a través de Resend, nuestro proveedor de email. Consultá su política de privacidad en resend.com/legal/privacy-policy.",
              en: "Delivery is handled by Resend, our email provider. See their privacy policy at resend.com/legal/privacy-policy.",
              pt: "O envio é feito pela Resend, nosso provedor de e-mail. Veja a política de privacidade deles em resend.com/legal/privacy-policy.",
              zh: "邮件由我们的邮件服务提供商Resend发送。其隐私政策请见resend.com/legal/privacy-policy。",
            })}
          </li>
        </ul>

        <h2>{pick(lang, {
          es: "Publicaciones de X",
          en: "Posts from X",
          pt: "Publicações do X",
          zh: "来自X的帖子",
        })}</h2>
        <ul>
          <li>
            {pick(lang, {
              es: "La barra lateral de todas las páginas y la página de IA al Día muestran las últimas publicaciones de la cuenta de Promptea en X (Twitter). Desde la versión 1.8.7 las muestra Promptea mismo, como texto: nuestro servidor las obtiene de Buffer, la herramienta con la que las publicamos (o, si no está disponible, de la información pública de X sobre cada publicación), las guarda unas horas en caché y las incluye en la página.",
              en: "The sidebar of every page and AI Daily show the latest posts of Promptea's X (Twitter) account. Since version 1.8.7 Promptea shows them itself, as text: our server gets them from Buffer, the tool we publish them with (or, when it is unavailable, from X's public information about each post), keeps them in a cache for a few hours and includes them in the page.",
              pt: "A barra lateral de todas as páginas e o AI Daily mostram as últimas publicações da conta do Promptea no X (Twitter). Desde a versão 1.8.7 o próprio Promptea as exibe, como texto: nosso servidor as obtém do Buffer, a ferramenta com que publicamos (ou, quando ele não está disponível, das informações públicas do X sobre cada publicação), guarda em cache por algumas horas e as inclui na página.",
              zh: "每个页面的侧边栏和AI Daily会显示Promptea的X（Twitter）账号的最新帖子。自1.8.7版本起，这些帖子由Promptea自己以文本形式显示：我们的服务器从Buffer（我们用来发布帖子的工具）获取帖子（Buffer不可用时，则从X公开的每条帖子信息中获取），在缓存中保留几个小时，然后放入页面。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "Tu navegador no carga ningún script, imagen ni widget de X ni de otro tercero para mostrarlas, y no se envía ningún dato tuyo a X ni a Buffer. Solo te conectás con X si abrís un enlace de una publicación o del perfil; desde ahí rige la política de privacidad de X (x.com/privacy).",
              en: "Your browser loads no script, image or widget from X or any other third party to show them, and none of your data is sent to X or Buffer. You only connect to X if you open the link of a post or of the profile; from there X's privacy policy applies (x.com/privacy).",
              pt: "Seu navegador não carrega nenhum script, imagem ou widget do X nem de outro terceiro para exibi-las, e nenhum dado seu é enviado ao X ou ao Buffer. Você só se conecta ao X se abrir o link de uma publicação ou do perfil; a partir daí vale a política de privacidade do X (x.com/privacy).",
              zh: "为了显示这些帖子，您的浏览器不会加载任何来自X或其他第三方的脚本、图片或小组件，您的任何数据也不会发送给X或Buffer。只有当您打开某条帖子或账号主页的链接时，才会连接到X；此后适用X的隐私政策（x.com/privacy）。",
            })}
          </li>
        </ul>

        <h2>{pick(lang, { es: "Almacenamiento en tu navegador", en: "Storage in your browser", pt: "Armazenamento no seu navegador", zh: "浏览器中的本地存储" })}</h2>
        <ul>
          <li>
            {pick(lang, {
              es: "Guardamos en tu navegador (localStorage), sin enviarlo a ningún servidor: lo que elegís en Personalizar (el fondo animado, la tipografía y el color al pasar el mouse), si ocultaste el aviso para agentes de IA, si cerraste los avisos del newsletter (para no volver a mostrártelos por unos días) y si ya te suscribiste. Mientras la pestaña está abierta también guardamos ahí (sessionStorage) lo que venías escribiendo y el último resultado, para que no se pierdan al cambiar de sección; se borran al cerrar la pestaña.",
              en: "We keep in your browser (localStorage), without sending it to any server: what you choose in Customize (the animated background, the typeface and the hover colour), whether you hid the notice for AI agents, whether you dismissed the newsletter prompts (so they are not shown again for a few days) and whether you already subscribed. While the tab is open we also keep there (sessionStorage) what you were typing and the last result, so they survive a change of section; they are erased when you close the tab.",
              pt: "Guardamos no seu navegador (localStorage), sem enviar a nenhum servidor: o que você escolhe em Personalizar (o fundo animado, a tipografia e a cor ao passar o mouse), se você ocultou o aviso para agentes de IA, se fechou os avisos da newsletter (para não mostrá-los de novo por alguns dias) e se você já assinou. Enquanto a aba está aberta também guardamos ali (sessionStorage) o que você estava escrevendo e o último resultado, para não se perderem ao trocar de seção; são apagados ao fechar a aba.",
              zh: "我们会在您的浏览器中（localStorage）保存以下内容，且不会发送到任何服务器：您在“个性化”中的选择（动态背景、字体和悬停颜色）、您是否隐藏了面向AI智能体的提示、您是否关闭了邮件通讯的订阅提示（以便几天内不再显示），以及您是否已经订阅。标签页打开期间，我们还会在其中（sessionStorage）保存您正在输入的内容和最近一次的结果，以免切换栏目时丢失；关闭标签页后即被清除。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "La Biblioteca de prompts guarda tus análisis recientes (el prompt original y el optimizado, el puntaje y la fecha) y los flujos que guardás (la tarea, sus pasos y cuáles ya hiciste) únicamente en tu navegador. Esos prompts no salen de tu dispositivo por el hecho de estar en la Biblioteca, no tenemos acceso a ellos y no se sincronizan. Podés borrarlos uno por uno o todos juntos desde la Biblioteca, o limpiando los datos del sitio en tu navegador.",
              en: "The Prompt Library keeps your recent analyses (the original and optimized prompt, the score and the date) and the flows you save (the task, its steps and which ones are done) only in your browser. Those prompts do not leave your device because they are in the Library, we have no access to them and they are not synced. You can delete them one by one or all at once from the Library, or by clearing the site data in your browser.",
              pt: "A Biblioteca de prompts guarda suas análises recentes (o prompt original e o otimizado, a pontuação e a data) e os fluxos que você salva (a tarefa, seus passos e quais já foram feitos) somente no seu navegador. Esses prompts não saem do seu dispositivo por estarem na Biblioteca, não temos acesso a eles e eles não são sincronizados. Você pode excluí-los um a um ou todos de uma vez pela Biblioteca, ou limpando os dados do site no navegador.",
              zh: "提示词库只在您的浏览器中保存您最近的分析（原始提示词、优化后的提示词、评分和日期）以及您保存的流程（任务、步骤及已完成的步骤）。这些提示词不会因为存放在提示词库中而离开您的设备，我们无法访问它们，它们也不会被同步。您可以在提示词库中逐条删除或一次性全部删除，也可以清除浏览器中的网站数据。",
            })}
          </li>
          <li>
            {pick(lang, {
              es: "Las tarjetas compartibles del resultado codifican en la URL solo el puntaje y su desglose, nunca el texto del prompt.",
              en: "Shareable result cards encode only the score and its breakdown in the URL, never the prompt text.",
              pt: "Os cartões de resultado para compartilhar codificam na URL apenas a pontuação e o detalhamento, nunca o texto do prompt.",
              zh: "可分享的结果卡片只会在URL中编码评分及其明细，绝不包含提示词文本。",
            })}
          </li>
        </ul>

        <h2>{pick(lang, { es: "Retención", en: "Retention", pt: "Retenção", zh: "数据保留" })}</h2>
        <p>
          {pick(lang, {
            es: "La telemetría se retiene por tiempo limitado con una política TTL (time-to-live) y luego se elimina automáticamente. El feedback general se conserva mientras sea útil para mejorar el producto. Los datos de suscripción al newsletter se conservan mientras tu suscripción esté activa; al desuscribirte, tu email se marca como inactivo.",
            en: "Telemetry is retained for a limited time using a TTL (time-to-live) policy and then removed automatically. General feedback is kept for as long as it is useful for improving the product. Newsletter subscription data is kept while your subscription is active; upon unsubscribing, your email is marked inactive.",
            pt: "A telemetria é mantida por tempo limitado, com uma política de TTL (time-to-live), e depois removida automaticamente. O feedback geral é mantido enquanto for útil para melhorar o produto. Os dados de inscrição na newsletter são mantidos enquanto a inscrição estiver ativa; ao cancelar, seu e-mail é marcado como inativo.",
            zh: "遥测数据按TTL（time-to-live，生存时间）策略保留有限的时间，之后自动删除。一般反馈在对改进产品有帮助期间予以保留。邮件通讯的订阅数据在您的订阅有效期间保留；您退订后，您的邮箱会被标记为未激活。",
          })}
        </p>
      </article>
    </main>
  );
}
