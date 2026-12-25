# Constrained Rome booking explanations

`GET /api/v1/rome/booking-explanation` explains the existing Rome booking order for one validated stay window. It is not an open chat endpoint and it does not accept a traveller-written prompt.

## Safety contract

1. `bookingpriority` calculates the order from the checked official catalogue.
2. `aiexplanation` builds a read-only fact package from that deterministic result.
3. When model mode is enabled, the first model request must call only `get_rome_booking_facts`.
4. The server checks that the tool request is for Rome and exactly matches the selected dates.
5. The server returns only the verified fact package to the model, then asks for a short explanation.
6. The server rejects a model response containing numbers, URLs, prices, availability, inventory, or sell-out claims. It also rejects a response that names attractions in a different order from the results page. It returns a rule-based template instead.
7. The results page shows the text under "Why this order", says whether AI or the rules wrote it, and lists the facts. It hides the text when the request fails or the facts are in a different order from the page.

The response always identifies whether `mode` is `MODEL` or `TEMPLATE_FALLBACK`. A model failure never removes the booking order or turns missing data into a ticket conclusion.

The repeatable boundary and fallback evaluation is recorded in [ai-agent-evaluation.md](ai-agent-evaluation.md).

## Configuration

Model mode is disabled by default. To enable it on the Spring Boot service only, set these Render secrets:

```text
AI_EXPLANATION_ENABLED=true
OPENAI_API_KEY=your_server_only_key
AI_EXPLANATION_MODEL=gpt-5.6
AI_MONTHLY_TOKEN_LIMIT=your_monthly_limit
```

`AI_MONTHLY_TOKEN_LIMIT` is required. Its default is `0`, which sends no model request at all. The limit covers every model feature and is counted in MySQL (`ai_usage_monthly`), so a restart does not reset it. Each request reserves its largest possible size before it is sent, then the reservation is replaced by the usage the provider reports. To choose a number, divide your monthly budget by the provider's current output price per token. Also set a hard spending limit in the provider's console.

One accepted explanation is reused for all visitors until the facts change or the server restarts. After a failure, the server waits five minutes before it tries the model again.

Do not set `OPENAI_API_KEY` in Vercel or any `VITE_*` variable. The browser calls the project backend; it never receives the model key. If the key is absent, the endpoint remains available with `TEMPLATE_FALLBACK`.

## 中文说明

`GET /api/v1/rome/booking-explanation` 会为一个已经验证的 Rome 行程日期窗口解释现有的预约顺序。它不是自由聊天接口，也不会接收用户自己输入的开放式问题。

## 安全契约

1. `bookingpriority` 只根据已经核对的官方目录计算顺序。
2. `aiexplanation` 从这个确定性结果中构建只读事实包。
3. 只有在启用模型模式时，第一次模型请求才必须调用唯一的 `get_rome_booking_facts` 工具。
4. 服务端会确认工具请求的城市是 Rome，并且日期与用户当前选择完全一致。
5. 服务端只把经过验证的事实包返回给模型，然后要求它生成简短解释。
6. 模型输出只要包含数字、网址、价格、余票、库存或售罄判断，或者景点出现的顺序与结果页不同，服务端就会拒绝该输出，并返回规则化模板说明。
7. 结果页在 “Why this order” 中显示解释，标明由 AI 还是规则生成，并列出依据。请求失败或顺序与页面不一致时，不显示解释。

响应会明确标注 `mode` 是 `MODEL` 还是 `TEMPLATE_FALLBACK`。模型失败不会让预约顺序消失，也不会把缺失数据变成票务结论。

可重复运行的事实边界和降级评估记录在 [ai-agent-evaluation.md](ai-agent-evaluation.md) 中。

## 配置

模型模式默认关闭。如需启用，只在 Spring Boot 的 Render 服务端设置以下 secret：

```text
AI_EXPLANATION_ENABLED=true
OPENAI_API_KEY=your_server_only_key
AI_EXPLANATION_MODEL=gpt-5.6
AI_MONTHLY_TOKEN_LIMIT=你的每月上限
```

`AI_MONTHLY_TOKEN_LIMIT` 必须设置。默认值为 `0`，表示完全不发送模型请求。所有模型功能共用这个上限，用量记录在 MySQL 的 `ai_usage_monthly` 表中，重启不会清零。每次请求先按最大可能用量预留，收到响应后再改为实际用量。计算方法：每月预算除以服务商当前的每 token 输出价格。同时应在服务商后台设置硬性消费上限。

一条通过检查的解释会供所有访客共用，直到事实变化或服务重启。模型失败后，服务端等待 5 分钟再重试。

不要在 Vercel 或任何 `VITE_*` 变量中设置 `OPENAI_API_KEY`。浏览器只会调用本项目后端，永远不会获得模型密钥。如果未配置该密钥，接口仍可用，但会返回 `TEMPLATE_FALLBACK`。
