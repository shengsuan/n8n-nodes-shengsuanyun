import { NodeConnectionTypes, type INodeType, type INodeTypeDescription, type SupplyData, type ISupplyDataFunctions } from 'n8n-workflow';
import { getConnectionHintNoticeField, ClientOptions, ShengSuanYunEmbeddings, logWrapper, modelParameter } from './ShengSuanYunEmbeddings';

export class EmbeddingsShengSuanYun implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'ShengSuanYun Embeddings',
		name: 'embeddingsShengSuanYun',
		usableAsTool: true,
		icon: { light: 'file:shengsuanyun.svg', dark: 'file:shengsuanyun.dark.svg' },
		credentials: [
			{
				name: 'shengSyanYunApi',
				required: true,
			},
		],
		group: ['transform'],
		version: [1, 1.1, 1.2],
		description: 'Use ShengSuanYun Embeddings',
		defaults: {
			name: 'ShengSuanYun Embeddings',
		},

		codex: {
			categories: ['AI'],
			subcategories: {
				AI: ['Embeddings'],
			},
			resources: {
				primaryDocumentation: [
					{
						url: 'https://docs.router.shengsuanyun.com/text-embedding',
					},
				],
			},
		},

		inputs: [],
		outputs: [NodeConnectionTypes.AiEmbedding],
		outputNames: ['Embeddings'],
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
		properties: [
			getConnectionHintNoticeField([NodeConnectionTypes.AiVectorStore]),
			{
				...modelParameter,
				default: 'openai/text-embedding-3-large',
				displayOptions: {
					show: {
						'@version': [1],
					},
				},
			},
			{
				...modelParameter,
				displayOptions: {
					hide: {
						'@version': [1],
					},
				},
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
						displayName: 'Base URL',
						name: 'baseURL',
						default: 'https://router.shengsuanyun.com/api/v1',
						description: 'Override the default base URL for the API',
						type: 'string',
						displayOptions: {
							hide: {
								'@version': [{ _cnd: { gte: 1.2 } }],
							},
						},
					},
					{
						displayName: 'Batch Size',
						name: 'batchSize',
						default: 512,
						typeOptions: { maxValue: 2048 },
						description: 'Maximum number of documents to send in each request',
						type: 'number',
					},
					{
						displayName: 'Dimensions',
						name: 'dimensions',
						default: 1536,
						description:
							'The number of dimensions the resulting output embeddings should have. Only supported in text-embedding-3 and later models.',
						type: 'options',
						options: [
							{
								name: '256',
								value: 256,
							},
							{
								name: '512',
								value: 512,
							},
							{
								name: '1024',
								value: 1024,
							},
							{
								name: '1536',
								value: 1536,
							},
							{
								name: '3072',
								value: 3072,
							},
						],
					},
					{
						displayName: 'Encoding Format',
						name: 'encodingFormat',
						type: 'options',
						description: 'The format to return the embeddings in',
						default: 'float',
						options: [
							{
								name: 'Float',
								value: 'float',
							},
							{
								name: 'Base64',
								value: 'base64',
							},
						],
					},
					{
						displayName: 'Strip New Lines',
						name: 'stripNewLines',
						default: true,
						description: 'Whether to strip new lines from the input text',
						type: 'boolean',
					},
					{
						displayName: 'Timeout',
						name: 'timeout',
						default: -1,
						description:
							'Maximum amount of time a request is allowed to take in seconds. Set to -1 for no timeout.',
						type: 'number',
					},
				],
			},
		],
	};

	async supplyData(this: ISupplyDataFunctions, itemIndex: number): Promise<SupplyData> {
		this.logger.debug('Supply data for embeddings');
		const credentials = await this.getCredentials('shengSyanYunApi');
		const options = this.getNodeParameter('options', itemIndex, {}) as {
			baseURL?: string;
			batchSize?: number;
			stripNewLines?: boolean;
			timeout?: number;
			dimensions?: number | undefined;
			encodingFormat?: 'float' | 'base64' | undefined;
		};

		if (options.timeout === -1) {
			options.timeout = undefined;
		}

		const config: ClientOptions = {};
		if (options.baseURL) {
			config.baseURL = options.baseURL;
		} else if (credentials.url) {
			config.baseURL = credentials.url as string;
		}

		if (config.baseURL) {
			config.fetchOptions = {
				dispatcher: config.baseURL ?? 'https://router.shengsuanyun.com/api/v1',
			};
		}

		const embeddings = new ShengSuanYunEmbeddings({
			model: this.getNodeParameter('model', itemIndex, 'openai/text-embedding-3-large') as string,
			apiKey: credentials.apiKey as string,
			batchSize: options.batchSize,
			stripNewLines: options.stripNewLines,
			timeout: options.timeout,
			dimensions: options.dimensions,
			encodingFormat: options.encodingFormat,
			config,
			context: this
		});
		return { response: logWrapper(embeddings, this) };
	}
}
