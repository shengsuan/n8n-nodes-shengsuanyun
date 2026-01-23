import { ISupplyDataFunctions, NodeConnectionTypes,SupplyData, 
	type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { ShengSuanYunChatModel, type Options } from './ShengSuanYunChatModel';
type OpenAICompatibleCredential = { apiKey: string; url: string };

export class LmChatShengSuanYun implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'ShengSuanYun Chat Model',
		name: 'lmChatShengSuanYun',
		icon: { light: 'file:shengsuanyun.svg', dark: 'file:shengsuanyun.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Chat with the ShengSuanYun API',
		defaults: {
			name: 'ShengSuanYun Chat Model',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.AiLanguageModel],
		credentials: [{ name: 'shengSyanYunApi', required: true }],
		requestDefaults: {
			baseURL: '={{ $credentials?.url }}',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
				'HTTP-Referer':'https://github.com/shengsuan/n8n-nodes-shengsuanyun',
				'X-Title': 'n8n-nodes-shengsuanyun',
			},
			ignoreHttpStatusErrors: true,
		},
		codex: {
			categories: ['AI'],
			subcategories: {
				AI: ['Language Models', 'Root Nodes'],
				'Language Models': ['Chat Models (Recommended)'],
			},
			resources: {
				primaryDocumentation: [
					{
						url: 'https://docs.n8n.io/integrations/builtin/cluster-nodes/sub-nodes/n8n-nodes-langchain.lmchatshengsuanyun/',
					},
				],
			},
		},

		properties: [
			{
				displayName: 'Model',
				name: 'model',
				type: 'options',
				description:'The model which will generate the completion. <a href="https://router.shengsuanyun.com/api/v1/models">Learn more</a>.',
				typeOptions: {
					loadOptions: {
						routing: {
							request: {
								method: 'GET',
								url: '/models',
							},
							output: {
								postReceive: [
									{
										type: 'rootProperty',
										properties: {
											property: 'data',
										},
									},
									{
										type: 'filter',
										properties: {
											pass: '={{$responseItem.support_apis && Array.isArray($responseItem.support_apis) && $responseItem.support_apis.length > 0 && ($responseItem.support_apis.includes("/v1/chat/completions") || $responseItem.support_apis.includes("/v1/responses"))}}',
										},
									},
									{
										type: 'setKeyValue',
										properties: {
											name: '={{$responseItem.id}}',
											value: '={{$responseItem.id}}',
										},
									},
									{
										type: 'sort',
										properties: {
											key: 'name',
										},
									},
								],
							},
						},
					},
				},
				routing: {
					send: {
						type: 'body',
						property: 'model',
					},
				},
				default: '',
			},
			{
				displayName: 'Options',
				name: 'options',
				placeholder: 'Add Option',
				description: 'Additional options to add',
				type: 'collection',
				default: {},
				options: [
					{
						displayName: 'Frequency Penalty',
						name: 'frequencyPenalty',
						default: 0,
						typeOptions: { maxValue: 2, minValue: -2, numberPrecision: 1 },
						description:"Positive values penalize new tokens based on their existing frequency in the text so far, decreasing the model's likelihood to repeat the same line verbatim",
						type: 'number',
					},
					{
						displayName: 'Max Retries',
						name: 'maxRetries',
						default: 2,
						description: 'Maximum number of retries to attempt',
						type: 'number',
					},
					{
						displayName: 'Maximum Number of Tokens',
						name: 'maxTokens',
						default: -1,
						description:'The maximum number of tokens to generate in the completion. Most models have a context length of 2048 tokens (except for the newest models, which support 32,768).',
						type: 'number',
						typeOptions: {
							maxValue: 32768,
						},
					},
					{
						displayName: 'Presence Penalty',
						name: 'presencePenalty',
						default: 0,
						typeOptions: { maxValue: 2, minValue: -2, numberPrecision: 1 },
						description:"Positive values penalize new tokens based on whether they appear in the text so far, increasing the model's likelihood to talk about new topics",
						type: 'number',
					},
					{
						displayName: 'Response Format',
						name: 'responseFormat',
						default: 'text',
						type: 'options',
						options: [
							{
								name: 'Text',
								value: 'text',
								description: 'Regular text response',
							},
							{
								name: 'JSON',
								value: 'json_object',
								description:'Enables JSON mode, which should guarantee the message the model generates is valid JSON',
							},
						],
					},
					{
						displayName: 'Sampling Temperature',
						name: 'temperature',
						default: 0.7,
						typeOptions: { maxValue: 2, minValue: 0, numberPrecision: 1 },
						description:'Controls randomness: Lowering results in less random completions. As the temperature approaches zero, the model will become deterministic and repetitive.',
						type: 'number',
					},
					{
						displayName: 'Timeout',
						name: 'timeout',
						default: 360000,
						description: 'Maximum amount of time a request is allowed to take in milliseconds',
						type: 'number',
					},
					{
						displayName: 'Top P',
						name: 'topP',
						default: 1,
						typeOptions: { maxValue: 1, minValue: 0, numberPrecision: 1 },
						description:'Controls diversity via nucleus sampling: 0.5 means half of all likelihood-weighted options are considered. We generally recommend altering this or temperature but not both.',
						type: 'number',
					},
				],
			},
		],
		usableAsTool: true,
	};

	async supplyData(this: ISupplyDataFunctions, itemIndex: number): Promise<SupplyData> {
		const credentials = await this.getCredentials<OpenAICompatibleCredential>('shengSyanYunApi');
		const modelName = this.getNodeParameter('model', itemIndex) as string;
		const options :Options = this.getNodeParameter('options', itemIndex, {}) 
		
		// Fetch model information to determine which API endpoint to use
		let endpoint = '/v1/chat/completions'; // default
		try {
			const modelsResponse = await this.helpers.httpRequest({
				method: 'GET',
				url: `${credentials.url}/models`,
				headers: {
					Authorization: `Bearer ${credentials.apiKey}`,
					'Content-Type': 'application/json',
					'HTTP-Referer': 'https://github.com/shengsuan/n8n-nodes-shengsuanyun',
					'X-Title': 'n8n-nodes-shengsuanyun',
				},
				json: true,
			}) as { data?: Array<{ id: string; support_apis?: string[] }> };

			const modelInfo = modelsResponse.data?.find(m => m.id === modelName);
			if (modelInfo?.support_apis && Array.isArray(modelInfo.support_apis)) {
				if (modelInfo.support_apis.includes('/v1/chat/completions')) {
					endpoint = '/v1/chat/completions';
				} else if (modelInfo.support_apis.includes('/v1/responses')) {
					endpoint = '/v1/responses';
				}
			}
		} catch (error) {
			// If fetching model info fails, use default endpoint
			this.logger.warn('Failed to fetch model info, using default endpoint', { error });
		}

		const model = new ShengSuanYunChatModel({
			apiKey: credentials.apiKey,
			baseURL: credentials.url,
			model: modelName,
			options: options, 
			httpRequest: this.helpers.httpRequest,
			endpoint,
		});

		return {
			response: model,
		};
	}
}
