import { NodeConnectionTypes, type ISupplyDataFunctions, type INodeProperties, type NodeConnectionType, NodeOperationError } from 'n8n-workflow';

export interface ClientOptions {
	baseURL?: string;
	apiKey?: string;
	timeout?: number;
	fetchOptions?: {
		dispatcher?: unknown;
	};
}
export function getProxyAgent(_targetUrl?: string): unknown {
	// 简化实现：不使用代理
	// 如果需要代理支持，可以在这里添加 ProxyAgent 逻辑
	return undefined;
}

export function getConnectionHintNoticeField( connectionTypes: Array<typeof NodeConnectionTypes.AiVectorStore>): INodeProperties {
	const connectionTypeNames = connectionTypes.map((type) => {
		if (type === NodeConnectionTypes.AiVectorStore) {
			return 'Vector Store';
		}
		return type;
	}).join(' or ');

	return {
		displayName: `This node must be connected to a ${connectionTypeNames.toLowerCase()}. <a data-action='openSelectiveNodeCreator' data-action-parameter-connectiontype='${connectionTypes[0]}'>Insert one</a>`,
		name: 'notice',
		type: 'notice',
		default: '',
		typeOptions: { containerClass: 'ndv-connection-hint-notice' },
	};
}

export interface ShengSuanYunEmbeddingsParams {
	model: string;
	apiKey: string;
	batchSize?: number;
	stripNewLines?: boolean;
	timeout?: number;
	dimensions?: number;
	encodingFormat?: 'float' | 'base64';
	config?: ClientOptions;
	context: ISupplyDataFunctions;
}

export class ShengSuanYunEmbeddings {
	private model: string;
	private apiKey: string;
	private batchSize: number;
	private stripNewLines: boolean;
	private timeout?: number;
	private dimensions?: number;
	private encodingFormat?: 'float' | 'base64';
	private baseURL: string;
	private context: ISupplyDataFunctions;

	constructor(params: ShengSuanYunEmbeddingsParams) {
		this.model = params.model;
		this.apiKey = params.apiKey;
		this.batchSize = params.batchSize ?? 512;
		this.stripNewLines = params.stripNewLines ?? true;
		this.timeout = params.timeout;
		this.dimensions = params.dimensions;
		this.encodingFormat = params.encodingFormat;
		this.baseURL = params.config?.baseURL ?? 'https://router.shengsuanyun.com/api/v1';
		this.context = params.context;
	}

	async embedQuery(text: string): Promise<number[]> {
		const processedText = this.stripNewLines ? text.replace(/\n/g, ' ') : text;
		const embeddings = await this.createEmbeddings([processedText]);
		return embeddings[0];
	}

	async embedDocuments(documents: string[]): Promise<number[][]> {
		const processedDocs = documents.map((doc) =>
			this.stripNewLines ? doc.replace(/\n/g, ' ') : doc,
		);

		const results: number[][] = [];
		for (let i = 0; i < processedDocs.length; i += this.batchSize) {
			const batch = processedDocs.slice(i, i + this.batchSize);
			const batchEmbeddings = await this.createEmbeddings(batch);
			results.push(...batchEmbeddings);
		}
		return results;
	}

	private async createEmbeddings(texts: string[]): Promise<number[][]> {
		const body: Record<string, unknown> = {
			model: this.model,
			input: texts,
		};

		if (this.dimensions !== undefined) {
			body.dimensions = this.dimensions;
		}

		if (this.encodingFormat !== undefined) {
			body.encoding_format = this.encodingFormat;
		}

		const controller = new AbortController();
		let timeoutId: ReturnType<typeof setTimeout> | undefined;

		if (this.timeout && this.timeout > 0) {
			timeoutId = setTimeout(() => controller.abort(), this.timeout * 1000);
		}

		try {
			const res = await this.context.helpers.httpRequest({
				url: `${this.baseURL}/embeddings`,
				method: 'POST',
				json: true,
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${this.apiKey}`,
					'HTTP-Referer': 'https://github.com/shengsuan/n8n-nodes-shengsuanyun',
                    'X-Title': 'n8n-nodes-shengsuanyun',
				},
				body: body,
			});

			if (!res.data) {
				throw new Error(`API request failed with status`);
			}
			return res.data;
			
		} finally {
			if (timeoutId) {
				clearTimeout(timeoutId);
			}
		}
	}
}

async function callMethodAsync<T>(
	target: T,
	parameters: {
		executeFunctions: ISupplyDataFunctions;
		connectionType: NodeConnectionType;
		currentNodeRunIndex: number;
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		method: (...args: any[]) => Promise<unknown>;
		arguments: unknown[];
	},
): Promise<unknown> {
	try {
		// eslint-disable-next-line @typescript-eslint/no-unsafe-argument
		return await parameters.method.call(target, ...parameters.arguments);
	} catch (e) {
		const connectedNode = parameters.executeFunctions.getNode();
		const error = new NodeOperationError(connectedNode, e as Error);

		parameters.executeFunctions.addOutputData(
			parameters.connectionType,
			parameters.currentNodeRunIndex,
			error,
		);
		throw error;
	}
}

export function logWrapper(originalInstance: ShengSuanYunEmbeddings,executeFunctions: ISupplyDataFunctions): ShengSuanYunEmbeddings {
	return new Proxy(originalInstance, {
		get: (target, prop) => {
			if (prop === 'embedDocuments' && 'embedDocuments' in target) {
				return async (documents: string[]): Promise<number[][]> => {
					const connectionType = NodeConnectionTypes.AiEmbedding;
					const { index } = executeFunctions.addInputData(connectionType, [
						[{ json: { documents } }],
					]);

					const res = (await callMethodAsync(target, {
						executeFunctions,
						connectionType,
						currentNodeRunIndex: index,
						method: target.embedDocuments.bind(target),
						arguments: [documents],
					})) as number[][];

					executeFunctions.addOutputData(connectionType, index, [[{ json: { res } }]]);
					return res;
				};
			}
			if (prop === 'embedQuery' && 'embedQuery' in target) {
				return async (query: string): Promise<number[]> => {
					const connectionType = NodeConnectionTypes.AiEmbedding;
					const { index } = executeFunctions.addInputData(connectionType, [[{ json: { query } }]]);
					const res = (await callMethodAsync(target, {
						executeFunctions,
						connectionType,
						currentNodeRunIndex: index,
						method: target.embedQuery.bind(target),
						arguments: [query],
					})) as number[];
					executeFunctions.addOutputData(connectionType, index, [[{ json: { res } }]]);
					return res;
				};
			}
			// eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-explicit-any
			return (target as any)[prop as string];
		},
	});
}

export const modelParameter: INodeProperties = {
	displayName: 'Model',
	name: 'model',
	type: 'options',
	description:'The model which will generate the embeddings. <a href="https://docs.router.shengsuanyun.com/text-embedding">Learn more</a>.',
	typeOptions: {
		loadOptions: {
			routing: {
				request: {
					method: 'GET',
					url: 'https://api.shengsuanyun.com/modelrouter/list?page=1&pageSize=100&inputModality=&companyId=&modelTypeId=2',
				},
				output: {
					postReceive: [
						{
							type: 'rootProperty',
							properties: {
								property: 'data.infos',
							},
						},
						{
							type: 'setKeyValue',
							properties: {
								name: '={{$responseItem.api_name}}',
								value: '={{$responseItem.api_name}}',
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
	default: 'openai/text-embedding-3-large',
};
