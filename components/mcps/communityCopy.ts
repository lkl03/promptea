// components/mcps/communityCopy.ts — v2.1.4. The community section, what the
// automatic checks look at and why a submission did not pass.

import type { Lang } from "@/lib/domain";
import type { CheckCode } from "@/lib/mcps/checkCodes";

type T = Record<Lang, string>;

export const MCM = {
  title: { es: "Hechos por la comunidad", en: "Built by the community", pt: "Feitos pela comunidade", zh: "社区作品" },
  lede: {
    es: "Servidores que publica cualquier persona. Pasan controles automáticos antes de aparecer, pero Promptea no revisó su código.",
    en: "Servers anyone can publish. They pass automatic checks before they appear, but Promptea has not reviewed their code.",
    pt: "Servidores que qualquer pessoa pode publicar. Passam por verificações automáticas antes de aparecer, mas o Promptea não revisou o código.",
    zh: "任何人都可以发布的服务器。上线前会通过自动检查，但Promptea并未审查其代码。",
  },
  count: { es: "de la comunidad", en: "from the community", pt: "da comunidade", zh: "个社区作品" },
  empty: { es: "Todavía no hay ninguno. El primero puede ser el tuyo.", en: "None yet. Yours can be the first.", pt: "Ainda não há nenhum. O primeiro pode ser o seu.", zh: "暂时还没有。你的可以成为第一个。" },
  publishYours: { es: "Publicar el tuyo", en: "Publish yours", pt: "Publicar o seu", zh: "发布你的服务器" },
  seeAll: { es: "Ver los {n} de la comunidad", en: "See all {n} from the community", pt: "Ver os {n} da comunidade", zh: "查看全部{n}个社区服务器" },
  origin: { es: "Origen", en: "Source", pt: "Origem", zh: "来源" },
  verifiedOnly: { es: "Verificados", en: "Verified", pt: "Verificados", zh: "已验证" },
  checksPassed: { es: "Controles automáticos", en: "Automatic checks", pt: "Verificações automáticas", zh: "自动检查" },
  report: { es: "Reportar un problema", en: "Report a problem", pt: "Relatar um problema", zh: "举报问题" },
  failedTitle: { es: "Todavía no se puede publicar", en: "It cannot be published yet", pt: "Ainda não dá para publicar", zh: "暂时无法发布" },
  failedBody: { es: "Corregí esto y volvé a enviarlo:", en: "Fix this and send it again:", pt: "Corrija isto e envie de novo:", zh: "请修正以下问题后重新提交：" },
  unavailable: {
    es: "No pudimos completar los controles: GitHub o el registro del paquete no respondió. Probá de nuevo en unos minutos.",
    en: "We could not finish the checks: GitHub or the package registry did not answer. Try again in a few minutes.",
    pt: "Não conseguimos concluir as verificações: o GitHub ou o registro do pacote não respondeu. Tente de novo em alguns minutos.",
    zh: "无法完成检查：GitHub或软件包仓库没有响应。请几分钟后再试。",
  },
  viewYours: { es: "Ver tu MCP", en: "View your MCP", pt: "Ver o seu MCP", zh: "查看你的MCP" },
} satisfies Record<string, T>;

/** What the submit page says is checked. */
export const CHECK_LIST: T[] = [
  { es: "El repositorio es público y habla de un servidor MCP.", en: "The repository is public and describes an MCP server.", pt: "O repositório é público e descreve um servidor MCP.", zh: "代码仓库是公开的，并且介绍的是MCP服务器。" },
  { es: "El paquete, la imagen o la URL figura en el README de ese repositorio.", en: "The package, image or URL appears in that repository's README.", pt: "O pacote, a imagem ou a URL aparece no README desse repositório.", zh: "软件包、镜像或URL出现在该仓库的README中。" },
  { es: "El paquete existe, no está dado de baja y no tiene reportes de malware en OSV.", en: "The package exists, is not deprecated and has no malware reports in OSV.", pt: "O pacote existe, não foi descontinuado e não tem relatos de malware no OSV.", zh: "软件包存在、未被弃用，且在OSV中没有恶意软件报告。" },
  { es: "El comando usa npx, bunx, uvx o docker, sin scripts ni acceso a todo tu disco.", en: "The command uses npx, bunx, uvx or docker, with no scripts and no access to your whole disk.", pt: "O comando usa npx, bunx, uvx ou docker, sem scripts nem acesso ao disco inteiro.", zh: "命令使用npx、bunx、uvx或docker，不含脚本，也不会访问整个磁盘。" },
  { es: "El texto no trae instrucciones escondidas para la IA ni usa el nombre de un servidor verificado.", en: "The text has no hidden instructions for the AI and does not use a verified server's name.", pt: "O texto não traz instruções escondidas para a IA nem usa o nome de um servidor verificado.", zh: "文本中没有针对AI的隐藏指令，也没有冒用已验证服务器的名称。" },
];

export const CHECK_REASONS: Record<CheckCode, T> = {
  repo_unreadable: {
    es: "No encontramos un README.md en la rama principal del repositorio. Tiene que ser público.",
    en: "We found no README.md on the repository's default branch. It has to be public.",
    pt: "Não encontramos um README.md no branch principal do repositório. Ele precisa ser público.",
    zh: "在仓库的默认分支上找不到README.md。仓库必须是公开的。",
  },
  not_mcp: {
    es: "El README no menciona que sea un servidor MCP.",
    en: "The README does not say it is an MCP server.",
    pt: "O README não diz que é um servidor MCP.",
    zh: "README中没有说明这是MCP服务器。",
  },
  command_not_allowed: {
    es: "El comando tiene que ser npx, bunx, uvx o docker run con el paquete o la imagen, sin opciones que ejecuten otra cosa.",
    en: "The command has to be npx, bunx, uvx or docker run with the package or image, with no options that run something else.",
    pt: "O comando precisa ser npx, bunx, uvx ou docker run com o pacote ou a imagem, sem opções que executem outra coisa.",
    zh: "命令必须是npx、bunx、uvx或docker run加上软件包或镜像，且不能带有会执行其他内容的选项。",
  },
  unsafe_args: {
    es: "Un argumento tiene símbolos de consola, da acceso a todo el disco o desactiva una protección.",
    en: "An argument has shell symbols, gives access to the whole disk or turns off a protection.",
    pt: "Um argumento tem símbolos de shell, dá acesso ao disco inteiro ou desativa uma proteção.",
    zh: "某个参数包含shell符号、授予整个磁盘的访问权限，或关闭了安全保护。",
  },
  package_unknown: {
    es: "Ese paquete o esa versión no existe en npm o PyPI.",
    en: "That package or version does not exist on npm or PyPI.",
    pt: "Esse pacote ou essa versão não existe no npm ou no PyPI.",
    zh: "npm或PyPI上不存在该软件包或版本。",
  },
  package_not_in_repo: {
    es: "El README no menciona el paquete o la imagen del comando. Agregá ahí cómo instalarlo.",
    en: "The README does not mention the package or image in the command. Add the install step there.",
    pt: "O README não menciona o pacote ou a imagem do comando. Adicione ali como instalar.",
    zh: "README中没有提到命令里的软件包或镜像。请在其中补充安装方法。",
  },
  package_other_repo: {
    es: "El paquete o la imagen pertenece a otro dueño de GitHub, no al de este repositorio.",
    en: "The package or image belongs to another GitHub owner, not this repository's.",
    pt: "O pacote ou a imagem pertence a outro dono no GitHub, não ao deste repositório.",
    zh: "该软件包或镜像属于其他GitHub所有者，而不是此仓库的所有者。",
  },
  package_deprecated: {
    es: "Esa versión del paquete está dada de baja.",
    en: "That version of the package is deprecated.",
    pt: "Essa versão do pacote foi descontinuada.",
    zh: "该软件包版本已被弃用。",
  },
  malware: {
    es: "Esa versión del paquete tiene un reporte de malware en OSV.",
    en: "That version of the package has a malware report in OSV.",
    pt: "Essa versão do pacote tem um relato de malware no OSV.",
    zh: "该软件包版本在OSV中有恶意软件报告。",
  },
  url_not_in_repo: {
    es: "El README no menciona esa URL. Agregala tal cual.",
    en: "The README does not mention that URL. Add it exactly as it is.",
    pt: "O README não menciona essa URL. Adicione-a exatamente como está.",
    zh: "README中没有提到该URL。请原样添加。",
  },
  url_not_allowed: {
    es: "La URL es un túnel temporal o un acortador. Usá el dominio definitivo.",
    en: "The URL is a temporary tunnel or a link shortener. Use the final domain.",
    pt: "A URL é um túnel temporário ou um encurtador. Use o domínio definitivo.",
    zh: "该URL是临时隧道或短链接。请使用正式域名。",
  },
  suspicious_text: {
    es: "El nombre, la descripción o una herramienta tiene texto que parece una instrucción para la IA. Describí solo qué hace.",
    en: "The name, the description or a tool has text that reads like an instruction to the AI. Describe only what it does.",
    pt: "O nome, a descrição ou uma ferramenta tem texto que parece uma instrução para a IA. Descreva só o que faz.",
    zh: "名称、描述或某个工具中的文本像是给AI的指令。请只描述其功能。",
  },
  name_taken: {
    es: "Ese nombre se confunde con el de un servidor verificado. Elegí otro.",
    en: "That name can be mistaken for a verified server's. Choose another one.",
    pt: "Esse nome se confunde com o de um servidor verificado. Escolha outro.",
    zh: "该名称容易与已验证的服务器混淆。请换一个。",
  },
};
