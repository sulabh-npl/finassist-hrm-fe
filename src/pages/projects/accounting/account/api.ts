import { apiClient } from "@/utils/api";
import type {
    Account,
    AccountType,
    AccountSubType,
    CashAccountType,
    AccountOpeningBalance,
} from "@/types/account";

export type CreateAccountInput = {
    name: string;
    description?: string;

    cashAccountType?: CashAccountType;

    type: AccountType;
    subType?: AccountSubType;

    odLimit?: number;
    interestRate?: number;
    accumulatedInterest?: number;

    isCapitalized?: boolean;
};

export type UpdateAccountInput = {
    name?: string;
    description?: string;

    odLimit?: number;
    interestRate?: number;
    accumulatedInterest?: number;

    isCapitalized?: boolean;
};

export type OpeningBalanceInput = {
    debit?: number;
    credit?: number;
    description?: string;
};

export type GetAllAccountsQuery = {
    type?: AccountType;
    subType?: AccountSubType;
    cashAccountType?: CashAccountType;
    limit?: number;
    page?: number;
    isLeaf?: boolean;
    isCashAccount?: boolean;
};

type SingleAccountResponse = {
    success: boolean;
    data: Account;
};

export async function getAccounts(
    projectId: string,
    query?: GetAllAccountsQuery,
): Promise<Account[]> {
    const response = await apiClient.get(`/projects/${projectId}/accounting/accounts`, {
        params: query,
    });
    return response.data.data;
}

export async function createAccount(
    projectId: string,
    payload: CreateAccountInput,
): Promise<Account> {
    const response = await apiClient.post<SingleAccountResponse>(
        `/projects/${projectId}/accounting/accounts`,
        payload,
    );
    return response.data.data;
}

export async function getAccountById(projectId: string, accountId: string): Promise<Account> {
    const response = await apiClient.get<SingleAccountResponse>(
        `/projects/${projectId}/accounting/accounts/${accountId}`,
    );
    return response.data.data;
}

export async function updateAccount(
    projectId: string,
    accountId: string,
    payload: UpdateAccountInput,
): Promise<Account> {
    const response = await apiClient.put<SingleAccountResponse>(
        `/projects/${projectId}/accounting/accounts/${accountId}`,
        payload,
    );
    return response.data.data;
}

export async function getAccountOpeningBalance(
    projectId: string,
    accountId: string,
): Promise<AccountOpeningBalance[]> {
    try {
        const response = await apiClient.get(
            `/projects/${projectId}/accounting/accounts/${accountId}/opening-balance`,
        );
        return response.data.data;
    } catch (error) {
        const response = error as { response?: { status?: number } };
        if (response.response?.status === 404) {
            return [];
        }

        throw error;
    }
}

export async function addAccountOpeningBalance(
    projectId: string,
    accountId: string,
    payload: OpeningBalanceInput,
): Promise<AccountOpeningBalance> {
    const response = await apiClient.post(
        `/projects/${projectId}/accounting/accounts/${accountId}/opening-balance`,
        payload,
    );

    return response.data.data;
}

export async function deleteOpeningBalance(
    projectId: string,
    accountId: string,
    openingBalanceId: string,
): Promise<void> {
    await apiClient.delete(
        `/projects/${projectId}/accounting/accounts/${accountId}/opening-balance/${openingBalanceId}`,
    );
}
