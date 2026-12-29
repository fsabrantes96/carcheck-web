/**
 * Gerado pelo openapi-typescript a partir de api/openapi.json.
 * Não edite à mão: rode `npm run api:sync` (contrato novo do back) e
 * commite api/openapi.json e este arquivo juntos.
 */

export interface paths {
    "/auth/register": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["registerUser"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["login"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["logout"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getCurrentUser"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/email-verification/request": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["requestEmailVerification"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/email-verification/confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["confirmEmailVerification"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/password-reset/request": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["requestPasswordReset"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/password-reset/confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["resetPassword"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/personal-data": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getPersonalData"];
        put?: never;
        post: operations["savePersonalData"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/phone/request": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["requestPhoneCode"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/phone/confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["confirmPhone"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/auth/phone": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getPhone"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inspectors": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listInspectors"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inspectors/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getMyInspectorProfile"];
        put?: never;
        post: operations["createMyInspectorProfile"];
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["updateMyInspectorProfile"];
        trace?: never;
    };
    "/inspectors/{id}/available-slots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listInspectorAvailableSlots"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/inspectors/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getInspector"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/inspectors": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listInspectorsForAdmin"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/inspectors/{id}/verify": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["verifyInspector"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/admin/inspectors/{id}/unverify": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["unverifyInspector"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/listings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listListings"];
        put?: never;
        post: operations["createListing"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/listings/mine": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listMyListings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/listings/mine/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getMyListing"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/listings/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getListing"];
        put?: never;
        post?: never;
        delete: operations["archiveListing"];
        options?: never;
        head?: never;
        patch: operations["updateListing"];
        trace?: never;
    };
    "/listings/{id}/pause": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["pauseListing"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/listings/{id}/activate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["activateListing"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/listings/{id}/mark-sold": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["markListingSold"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/listings/{id}/photos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["uploadListingPhoto"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/listings/{id}/photos/order": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["reorderListingPhotos"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/listings/{id}/photos/{photoId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete: operations["deleteListingPhoto"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/photos/{photoId}/{variant}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getPhoto"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/appointments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listAppointments"];
        put?: never;
        post: operations["createAppointment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/appointments/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getAppointment"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/appointments/{id}/seller-accept": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["acceptAppointmentAsSeller"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/appointments/{id}/seller-decline": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["declineAppointmentAsSeller"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/appointments/{id}/accept": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["acceptAppointment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/appointments/{id}/decline": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["declineAppointment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/appointments/{id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["cancelAppointment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/appointments/{id}/report": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getAppointmentReport"];
        put?: never;
        post: operations["submitAppointmentReport"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /**
         * @description Código do erro, estável e legível por máquina. O cliente decide por ele, não pela mensagem, que é texto para pessoas e pode mudar. A lista pode crescer; trate code desconhecido pelo status HTTP.
         * @enum {string}
         */
        ErrorCode: "VALIDATION_FAILED" | "INVALID_ID" | "INVALID_URL_PARAM" | "INVALID_BODY" | "BAD_REQUEST" | "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "ROUTE_NOT_FOUND" | "CONFLICT" | "TRANSACTION_CONFLICT" | "PRECONDITION_FAILED" | "PAYLOAD_TOO_LARGE" | "UNSUPPORTED_MEDIA_TYPE" | "RANGE_NOT_SATISFIABLE" | "TOO_MANY_REQUESTS" | "INTERNAL_ERROR" | "INVALID_CREDENTIALS" | "EMAIL_ALREADY_REGISTERED" | "LISTING_NOT_FOUND" | "INSPECTOR_NOT_FOUND" | "INSPECTOR_PROFILE_NOT_FOUND" | "APPOINTMENT_NOT_FOUND" | "INSPECTOR_PROFILE_EXISTS" | "INVALID_STATE" | "APPOINTMENT_EXPIRED" | "STATE_CHANGED" | "LISTING_HAS_PAID_APPOINTMENT" | "APPOINTMENT_DUPLICATE" | "SLOT_UNAVAILABLE" | "INSPECTOR_UNAVAILABLE" | "INSPECTOR_NOT_VERIFIED" | "PRICE_BELOW_MINIMUM" | "INVALID_SCHEDULE" | "INSPECTOR_ADDRESS_MISSING" | "REPORT_TOO_EARLY" | "REPORT_NOT_FOUND" | "PHOTO_LIMIT_REACHED" | "INVALID_PHOTO" | "PHOTO_NOT_FOUND" | "EMAIL_ALREADY_VERIFIED" | "LINK_REQUEST_TOO_SOON" | "LINK_REQUEST_DAILY_LIMIT" | "LINK_INVALID" | "LINK_FROM_ANOTHER_ACCOUNT" | "EMAIL_NOT_VERIFIED" | "APPOINTMENT_DAILY_LIMIT" | "UNDERAGE" | "PERSONAL_DATA_ALREADY_SAVED" | "CPF_ALREADY_REGISTERED" | "PHONE_ALREADY_CONFIRMED" | "PHONE_CODE_TOO_SOON" | "PHONE_CODE_DAILY_LIMIT" | "PHONE_CODE_EXPIRED" | "PHONE_CODE_INVALID" | "PHONE_ALREADY_REGISTERED" | "SMS_SEND_FAILED";
        ErrorResponseDto: {
            /**
             * @description Status HTTP
             * @example 404
             */
            statusCode: number;
            /**
             * @description Código do erro, estável e legível por máquina. O cliente decide por ele, não pela mensagem, que é texto para pessoas e pode mudar. A lista pode crescer; trate code desconhecido pelo status HTTP.
             * @example LISTING_NOT_FOUND
             */
            code: components["schemas"]["ErrorCode"];
            /**
             * @description Nome do status HTTP
             * @example Not Found
             */
            error: string;
            /** @example Anúncio não encontrado */
            message: string;
            /**
             * @description Lista de erros de validação (só em 400 de validação)
             * @example [
             *       "email must be an email"
             *     ]
             */
            errors?: string[];
            /**
             * @description URL da requisição, com a query string
             * @example /listings/123
             */
            path: string;
            /**
             * Format: date-time
             * @example 2026-11-10T12:00:00.000Z
             */
            timestamp: string;
        };
        RegisterDto: {
            /** @example Maria Silva */
            name: string;
            /** @example maria@email.com */
            email: string;
            /** @description No máximo 72 bytes em UTF-8 (acentos ocupam 2 bytes; emoji, 4) */
            password: string;
        };
        UserResponseDto: {
            /** Format: uuid */
            id: string;
            name: string;
            email: string;
            /** Format: date-time */
            createdAt: string;
        };
        LoginDto: {
            /** @example maria@email.com */
            email: string;
            /** @example senha12345 */
            password: string;
        };
        LoginResponseDto: {
            user: components["schemas"]["UserResponseDto"];
        };
        /**
         * @description Papel global do usuário na plataforma. A lista pode crescer; trate valor desconhecido sem quebrar.
         * @enum {string}
         */
        Role: "USER" | "INSPECTOR" | "ADMIN";
        CurrentUserResponseDto: {
            /** Format: uuid */
            id: string;
            name: string;
            email: string;
            /** Format: date-time */
            createdAt: string;
            /** @description Roles atuais do usuário, lidas do banco (uma mudança vale na hora, sem novo login) */
            roles: components["schemas"]["Role"][];
            /** @description Se o e-mail da conta já foi confirmado pelo link, lido do banco a cada requisição. Sem confirmação, publicar anúncio, pedir avaliação, criar perfil de avaliador, salvar os dados pessoais e pedir o código do celular respondem 403 EMAIL_NOT_VERIFIED. */
            emailVerified: boolean;
        };
        ConfirmEmailVerificationDto: {
            /** @description O código que veio no link do e-mail, depois de #codigo= */
            token: string;
        };
        RequestPasswordResetDto: {
            /** @example maria@email.com */
            email: string;
        };
        ResetPasswordDto: {
            /** @description O código que veio no link do e-mail, depois de #codigo= */
            token: string;
            /** @description No máximo 72 bytes em UTF-8 (acentos ocupam 2 bytes; emoji, 4) */
            password: string;
        };
        SavePersonalDataDto: {
            /**
             * @description 11 dígitos, com ou sem a pontuação 000.000.000-00, com os dígitos verificadores certos. Espaços nas pontas são ignorados
             * @example 123.456.789-09
             */
            cpf: string;
            /**
             * Format: date
             * @description aaaa-mm-dd, a partir de 1900-01-01 e não futura (o dia de hoje é o de Brasília)
             * @example 1990-05-20
             */
            birthDate: string;
        };
        PersonalDataResponseDto: {
            /**
             * @description CPF com só os dois últimos dígitos à mostra
             * @example ***.***.***-09
             */
            cpfMasked: string | null;
            /**
             * Format: date
             * @description Data de nascimento (aaaa-mm-dd)
             * @example 1990-05-20
             */
            birthDate: string | null;
        };
        RequestPhoneCodeDto: {
            /**
             * @description Celular brasileiro: DDD e 9 dígitos começados por 9, com ou sem espaços, parênteses, hífen e +55
             * @example (15) 99999-1234
             */
            phone: string;
        };
        ConfirmPhoneDto: {
            /**
             * @description Os 6 dígitos do SMS, em texto. Espaços nas pontas são ignorados
             * @example 123456
             */
            code: string;
        };
        PhoneResponseDto: {
            /**
             * @description Celular confirmado, com só o DDD e os quatro últimos dígitos à mostra; null sem celular confirmado
             * @example (15) *****-1234
             */
            phoneMasked: string | null;
        };
        /**
         * @description Sigla da UF (uma das 27)
         * @enum {string}
         */
        BrazilianState: "AC" | "AL" | "AP" | "AM" | "BA" | "CE" | "DF" | "ES" | "GO" | "MA" | "MT" | "MS" | "MG" | "PA" | "PB" | "PR" | "PE" | "PI" | "RJ" | "RN" | "RS" | "RO" | "RR" | "SC" | "SP" | "SE" | "TO";
        /**
         * @description Ordem da lista de avaliadores.
         * @enum {string}
         */
        InspectorSort: "RECENT" | "PRICE_ASC";
        /**
         * @description Especialidade do avaliador.
         * @enum {string}
         */
        Specialty: "ENGINE" | "TRANSMISSION" | "SUSPENSION" | "BRAKES" | "ELECTRICAL" | "BODYWORK" | "AIR_CONDITIONING";
        InspectorResponseDto: {
            /**
             * Format: uuid
             * @description Id do perfil do avaliador (não é id de usuário)
             */
            id: string;
            name: string;
            bio: string;
            specialties: components["schemas"]["Specialty"][];
            city: string;
            /**
             * @description Sigla da UF (uma das 27)
             * @example SP
             */
            state: components["schemas"]["BrazilianState"];
            /** @description Bairro do avaliador, ou null se o perfil não tem endereço. O endereço completo não é público */
            neighborhood: string | null;
            /**
             * @deprecated
             * @description Raio de atendimento em km. Não é usado desde a versão de teste: o avaliador não se desloca, o local da avaliação é o endereço dele
             */
            serviceRadiusKm: number;
            /** @description Preço base em centavos */
            basePriceCents: number;
            verified: boolean;
        };
        PaginatedInspectorsResponseDto: {
            items: components["schemas"]["InspectorResponseDto"][];
            /** @description Total de avaliadores que podem receber pedido, em todas as páginas */
            total: number;
            page: number;
            limit: number;
        };
        InspectorAddressDto: {
            /** @example Rua das Oficinas */
            street: string;
            /**
             * @description Número, ou "S/N"
             * @example 123
             */
            number: string;
            /** @example Galpão 2 */
            complement?: string | null;
            /** @example Centro */
            neighborhood: string;
            /**
             * @description CEP com 8 dígitos, com ou sem hífen; gravado só com dígitos
             * @example 14780-000
             */
            zipCode: string;
        };
        CreateInspectorProfileDto: {
            /** @example Mecânico há 15 anos, especialista em câmbio. */
            bio: string;
            /**
             * @example [
             *       "ENGINE",
             *       "BRAKES"
             *     ]
             */
            specialties: components["schemas"]["Specialty"][];
            /** @example Barretos */
            city: string;
            /**
             * @description Sigla da UF (uma das 27). Espaços nas pontas e minúsculas são normalizados ("sp" vira "SP")
             * @example SP
             */
            state: components["schemas"]["BrazilianState"];
            /** @description Endereço onde o avaliador atende, sempre inteiro. Só o bairro é público */
            address: components["schemas"]["InspectorAddressDto"];
            /**
             * @deprecated
             * @description Raio de atendimento em km. Não é usado desde a versão de teste: o avaliador não se desloca, o local da avaliação é o endereço dele
             * @example 30
             */
            serviceRadiusKm: number;
            /**
             * @description Preço base em centavos (R$ 150,00 = 15000). Abaixo do mínimo da plataforma (MIN_INSPECTION_PRICE_CENTS, padrão R$ 50,00) responde 400
             * @example 15000
             */
            basePriceCents: number;
        };
        InspectorAddressResponseDto: {
            street: string;
            /** @description Número, ou "S/N" */
            number: string;
            complement: string | null;
            neighborhood: string;
            /**
             * @description CEP, só os 8 dígitos
             * @example 14780000
             */
            zipCode: string;
        };
        MyInspectorProfileResponseDto: {
            /**
             * Format: uuid
             * @description Id do perfil do avaliador (não é id de usuário)
             */
            id: string;
            name: string;
            bio: string;
            specialties: components["schemas"]["Specialty"][];
            city: string;
            /**
             * @description Sigla da UF (uma das 27)
             * @example SP
             */
            state: components["schemas"]["BrazilianState"];
            /** @description Bairro do avaliador, ou null se o perfil não tem endereço. O endereço completo não é público */
            neighborhood: string | null;
            /**
             * @deprecated
             * @description Raio de atendimento em km. Não é usado desde a versão de teste: o avaliador não se desloca, o local da avaliação é o endereço dele
             */
            serviceRadiusKm: number;
            /** @description Preço base em centavos */
            basePriceCents: number;
            verified: boolean;
            /** @description Endereço completo, ou null se o perfil não tem endereço */
            address: components["schemas"]["InspectorAddressResponseDto"] | null;
            /**
             * @description Comissão atual da plataforma em pontos-base (1000 = 10%)
             * @example 1000
             */
            platformFeeBps: number;
            /**
             * @description Repasse estimado em centavos sobre o preço base, com a comissão atual
             * @example 13500
             */
            estimatedPayoutCents: number;
        };
        UpdateInspectorProfileDto: {
            /** @example Mecânico há 15 anos, especialista em câmbio. */
            bio?: string;
            /**
             * @example [
             *       "ENGINE",
             *       "BRAKES"
             *     ]
             */
            specialties?: components["schemas"]["Specialty"][];
            /** @example Barretos */
            city?: string;
            /**
             * @description Sigla da UF (uma das 27). Espaços nas pontas e minúsculas são normalizados ("sp" vira "SP")
             * @example SP
             */
            state?: components["schemas"]["BrazilianState"];
            /** @description Endereço onde o avaliador atende, sempre inteiro. Só o bairro é público */
            address?: components["schemas"]["InspectorAddressDto"];
            /**
             * @deprecated
             * @description Raio de atendimento em km. Não é usado desde a versão de teste: o avaliador não se desloca, o local da avaliação é o endereço dele
             * @example 30
             */
            serviceRadiusKm?: number;
            /**
             * @description Preço base em centavos (R$ 150,00 = 15000). Abaixo do mínimo da plataforma (MIN_INSPECTION_PRICE_CENTS, padrão R$ 50,00) responde 400
             * @example 15000
             */
            basePriceCents?: number;
        };
        AvailableSlotDto: {
            /**
             * Format: date-time
             * @description Início, em ISO 8601 UTC
             * @example 2030-01-07T11:00:00.000Z
             */
            startsAt: string;
            /**
             * Format: date-time
             * @description Fim, em ISO 8601 UTC
             * @example 2030-01-07T12:00:00.000Z
             */
            endsAt: string;
        };
        AvailableSlotsResponseDto: {
            /**
             * @description Fuso da grade (nome IANA). Os dias de from e to e as horas de atendimento são deste fuso
             * @example America/Sao_Paulo
             */
            timeZone: string;
            /**
             * Format: date
             * @description Primeiro dia efetivamente consultado (aaaa-mm-dd)
             * @example 2030-01-07
             */
            from: string;
            /**
             * Format: date
             * @description Último dia efetivamente consultado, incluído (aaaa-mm-dd)
             * @example 2030-01-13
             */
            to: string;
            /** @description Horários livres, do mais cedo ao mais tarde */
            slots: components["schemas"]["AvailableSlotDto"][];
        };
        /**
         * @description Situação da verificação dos perfis de avaliador.
         * @enum {string}
         */
        AdminInspectorStatus: "PENDING" | "VERIFIED";
        AdminInspectorChangeDto: {
            /** @description true: verificou; false: tirou a verificação */
            verified: boolean;
            /** Format: date-time */
            at: string;
            /** @description Nome do administrador que fez a mudança */
            adminName: string;
        };
        AdminInspectorResponseDto: {
            /**
             * Format: uuid
             * @description Id do perfil do avaliador (não é id de usuário)
             */
            id: string;
            name: string;
            bio: string;
            specialties: components["schemas"]["Specialty"][];
            city: string;
            /**
             * @description Sigla da UF (uma das 27)
             * @example SP
             */
            state: components["schemas"]["BrazilianState"];
            /** @description Bairro do avaliador, ou null se o perfil não tem endereço. O endereço completo não é público */
            neighborhood: string | null;
            /**
             * @deprecated
             * @description Raio de atendimento em km. Não é usado desde a versão de teste: o avaliador não se desloca, o local da avaliação é o endereço dele
             */
            serviceRadiusKm: number;
            /** @description Preço base em centavos */
            basePriceCents: number;
            verified: boolean;
            /** Format: email */
            email: string;
            /** @description O e-mail da conta foi confirmado */
            emailVerified: boolean;
            /** @description Endereço completo, ou null se o perfil não tem endereço */
            address: components["schemas"]["InspectorAddressResponseDto"] | null;
            /**
             * Format: date-time
             * @description Quando o perfil foi criado
             */
            createdAt: string;
            /** @description Avaliações confirmadas (ACCEPTED) que ainda não começaram */
            upcomingAppointments: number;
            /** @description Última mudança da verificação feita por estas rotas, ou null se não há registro */
            lastChange: components["schemas"]["AdminInspectorChangeDto"] | null;
        };
        PaginatedAdminInspectorsResponseDto: {
            items: components["schemas"]["AdminInspectorResponseDto"][];
            /** @description Total de perfis com o status pedido, em todas as páginas */
            total: number;
            page: number;
            limit: number;
        };
        /**
         * @description Tipo de combustível do veículo.
         * @enum {string}
         */
        FuelType: "GASOLINE" | "ETHANOL" | "FLEX" | "DIESEL" | "ELECTRIC" | "HYBRID";
        /**
         * @description Tipo de câmbio do veículo.
         * @enum {string}
         */
        Transmission: "MANUAL" | "AUTOMATIC" | "CVT" | "AUTOMATED";
        VehicleResponseDto: {
            brand: string;
            model: string;
            /** @description Ano do veículo, de 1950 até o ano atual + 1 */
            year: number;
            /** @description Quilometragem */
            mileageKm: number;
            fuel: components["schemas"]["FuelType"];
            transmission: components["schemas"]["Transmission"];
        };
        ListingPhotoResponseDto: {
            /** Format: uuid */
            id: string;
            /** @description Largura da versão full */
            width: number;
            /** @description Altura da versão full */
            height: number;
            /**
             * Format: uri
             * @description WebP com largura máxima de 640
             */
            cardUrl: string;
            /**
             * Format: uri
             * @description WebP com lado maior até 1600
             */
            fullUrl: string;
        };
        ListingResponseDto: {
            /** Format: uuid */
            id: string;
            sellerName: string;
            title: string;
            description: string;
            /** @description Preço em centavos */
            priceCents: number;
            city: string;
            /**
             * @description Sigla da UF (uma das 27)
             * @example SP
             */
            state: components["schemas"]["BrazilianState"];
            vehicle: components["schemas"]["VehicleResponseDto"] | null;
            /** Format: date-time */
            createdAt: string;
            /** @description Na ordem de exibição; a primeira é a capa */
            photos: components["schemas"]["ListingPhotoResponseDto"][];
        };
        PaginatedListingsResponseDto: {
            items: components["schemas"]["ListingResponseDto"][];
            total: number;
            page: number;
            limit: number;
        };
        /**
         * @description Status do anúncio.
         * @enum {string}
         */
        ListingStatus: "ACTIVE" | "SOLD" | "PAUSED" | "ARCHIVED";
        MyListingResponseDto: {
            /** Format: uuid */
            id: string;
            sellerName: string;
            title: string;
            description: string;
            /** @description Preço em centavos */
            priceCents: number;
            city: string;
            /**
             * @description Sigla da UF (uma das 27)
             * @example SP
             */
            state: components["schemas"]["BrazilianState"];
            vehicle: components["schemas"]["VehicleResponseDto"] | null;
            /** Format: date-time */
            createdAt: string;
            /** @description Na ordem de exibição; a primeira é a capa */
            photos: components["schemas"]["ListingPhotoResponseDto"][];
            status: components["schemas"]["ListingStatus"];
        };
        PaginatedMyListingsResponseDto: {
            items: components["schemas"]["MyListingResponseDto"][];
            /** @description Total de anúncios do dono (sem os arquivados), em todas as páginas */
            total: number;
            page: number;
            limit: number;
        };
        VehicleDto: {
            /** @example Volkswagen */
            brand: string;
            /** @example Gol */
            model: string;
            /**
             * @description Ano do veículo, de 1950 até o ano atual + 1
             * @example 2018
             */
            year: number;
            /**
             * @description Quilometragem
             * @example 68000
             */
            mileageKm: number;
            fuel: components["schemas"]["FuelType"];
            transmission: components["schemas"]["Transmission"];
        };
        CreateListingDto: {
            /** @example Gol 1.0 2018 completo */
            title: string;
            /** @example Único dono, revisões em dia, pneus novos. */
            description: string;
            /**
             * @description Preço em centavos (R$ 45.000,00)
             * @example 4500000
             */
            priceCents: number;
            /** @example Boituva */
            city: string;
            /**
             * @description Sigla da UF (uma das 27). Espaços nas pontas e minúsculas são normalizados ("sp" vira "SP")
             * @example SP
             */
            state: components["schemas"]["BrazilianState"];
            vehicle: components["schemas"]["VehicleDto"];
        };
        UpdateListingDto: {
            /** @example Gol 1.0 2018 completo */
            title?: string;
            /** @example Único dono, revisões em dia, pneus novos. */
            description?: string;
            /**
             * @description Preço em centavos (R$ 45.000,00)
             * @example 4500000
             */
            priceCents?: number;
            /** @example Boituva */
            city?: string;
            /**
             * @description Sigla da UF (uma das 27). Espaços nas pontas e minúsculas são normalizados ("sp" vira "SP")
             * @example SP
             */
            state?: components["schemas"]["BrazilianState"];
            vehicle?: components["schemas"]["VehicleDto"];
        };
        ReorderListingPhotosDto: {
            /** @description Exatamente as fotos atuais do anúncio, na nova ordem; a primeira é a capa */
            photoIds: string[];
        };
        /**
         * @description Versão de uma foto de anúncio.
         * @enum {string}
         */
        PhotoVariant: "card" | "full";
        /**
         * @description Estado do agendamento. A lista pode crescer; trate valor desconhecido sem quebrar.
         * @enum {string}
         */
        AppointmentStatus: "AWAITING_SELLER" | "REQUESTED" | "ACCEPTED" | "AWAITING_PAYMENT" | "PAID" | "REPORT_SUBMITTED" | "DISPUTED" | "COMPLETED" | "DECLINED" | "CANCELLED" | "EXPIRED";
        AppointmentListingDto: {
            /** Format: uuid */
            id: string;
            title: string;
            city: string;
            /**
             * @description Sigla da UF (uma das 27)
             * @example SP
             */
            state: components["schemas"]["BrazilianState"];
        };
        AppointmentInspectorDto: {
            /**
             * Format: uuid
             * @description Id do perfil do avaliador (não é id de usuário)
             */
            profileId: string | null;
            name: string;
        };
        AppointmentPersonDto: {
            name: string;
        };
        AppointmentMeetingAreaDto: {
            neighborhood: string;
            city: string;
            /**
             * @description Sigla da UF (uma das 27)
             * @example SP
             */
            state: components["schemas"]["BrazilianState"];
        };
        /**
         * @description Quem executou uma ação no agendamento: comprador, vendedor, avaliador ou o sistema (expiração). A lista pode crescer; trate valor desconhecido sem quebrar.
         * @enum {string}
         */
        AppointmentActor: "BUYER" | "SELLER" | "INSPECTOR" | "SYSTEM";
        /**
         * @description Ação sobre o agendamento. A lista pode crescer; trate valor desconhecido sem quebrar.
         * @enum {string}
         */
        AppointmentAction: "ACCEPT" | "DECLINE" | "CONFIRM" | "CANCEL" | "SELLER_ACCEPT" | "SELLER_DECLINE" | "COMPLETE_WITH_REPORT";
        BuyerAppointmentResponseDto: {
            /** Format: uuid */
            id: string;
            status: components["schemas"]["AppointmentStatus"];
            listing: components["schemas"]["AppointmentListingDto"];
            inspector: components["schemas"]["AppointmentInspectorDto"];
            buyer: components["schemas"]["AppointmentPersonDto"];
            seller: components["schemas"]["AppointmentPersonDto"];
            /** Format: date-time */
            startsAt: string;
            /** Format: date-time */
            endsAt: string;
            /**
             * Format: date-time
             * @description Prazo da etapa atual; null quando ela não tem prazo (ex.: ACCEPTED)
             */
            expiresAt: string | null;
            /** @description Endereço completo da avaliação, só do aceite (ACCEPTED) em diante; null antes do aceite e em DECLINED, CANCELLED e EXPIRED, e num agendamento sem endereço registrado */
            meetingAddress: string | null;
            /** @description Bairro, cidade e estado da avaliação, em qualquer estado do agendamento. Pode ser null, inclusive com meetingAddress preenchido: os agendamentos criados antes da cópia do local não o têm */
            meetingArea: components["schemas"]["AppointmentMeetingAreaDto"] | null;
            /** @description Quem encerrou (recusa, cancelamento ou expiração) */
            endedBy: components["schemas"]["AppointmentActor"] | null;
            /** @description Ações que quem chama pode executar agora. COMPLETE_WITH_REPORT (enviar o laudo) aparece ao avaliador em todo ACCEPTED, mas o envio só é aceito a partir do startsAt */
            availableActions: components["schemas"]["AppointmentAction"][];
            /** Format: date-time */
            createdAt: string;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            myRole: "BUYER";
            /** @description Preço da avaliação em centavos */
            priceCents: number;
        };
        SellerAppointmentResponseDto: {
            /** Format: uuid */
            id: string;
            status: components["schemas"]["AppointmentStatus"];
            listing: components["schemas"]["AppointmentListingDto"];
            inspector: components["schemas"]["AppointmentInspectorDto"];
            buyer: components["schemas"]["AppointmentPersonDto"];
            seller: components["schemas"]["AppointmentPersonDto"];
            /** Format: date-time */
            startsAt: string;
            /** Format: date-time */
            endsAt: string;
            /**
             * Format: date-time
             * @description Prazo da etapa atual; null quando ela não tem prazo (ex.: ACCEPTED)
             */
            expiresAt: string | null;
            /** @description Endereço completo da avaliação, só do aceite (ACCEPTED) em diante; null antes do aceite e em DECLINED, CANCELLED e EXPIRED, e num agendamento sem endereço registrado */
            meetingAddress: string | null;
            /** @description Bairro, cidade e estado da avaliação, em qualquer estado do agendamento. Pode ser null, inclusive com meetingAddress preenchido: os agendamentos criados antes da cópia do local não o têm */
            meetingArea: components["schemas"]["AppointmentMeetingAreaDto"] | null;
            /** @description Quem encerrou (recusa, cancelamento ou expiração) */
            endedBy: components["schemas"]["AppointmentActor"] | null;
            /** @description Ações que quem chama pode executar agora. COMPLETE_WITH_REPORT (enviar o laudo) aparece ao avaliador em todo ACCEPTED, mas o envio só é aceito a partir do startsAt */
            availableActions: components["schemas"]["AppointmentAction"][];
            /** Format: date-time */
            createdAt: string;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            myRole: "SELLER";
        };
        InspectorAppointmentResponseDto: {
            /** Format: uuid */
            id: string;
            status: components["schemas"]["AppointmentStatus"];
            listing: components["schemas"]["AppointmentListingDto"];
            inspector: components["schemas"]["AppointmentInspectorDto"];
            buyer: components["schemas"]["AppointmentPersonDto"];
            seller: components["schemas"]["AppointmentPersonDto"];
            /** Format: date-time */
            startsAt: string;
            /** Format: date-time */
            endsAt: string;
            /**
             * Format: date-time
             * @description Prazo da etapa atual; null quando ela não tem prazo (ex.: ACCEPTED)
             */
            expiresAt: string | null;
            /** @description Endereço completo da avaliação, só do aceite (ACCEPTED) em diante; null antes do aceite e em DECLINED, CANCELLED e EXPIRED, e num agendamento sem endereço registrado */
            meetingAddress: string | null;
            /** @description Bairro, cidade e estado da avaliação, em qualquer estado do agendamento. Pode ser null, inclusive com meetingAddress preenchido: os agendamentos criados antes da cópia do local não o têm */
            meetingArea: components["schemas"]["AppointmentMeetingAreaDto"] | null;
            /** @description Quem encerrou (recusa, cancelamento ou expiração) */
            endedBy: components["schemas"]["AppointmentActor"] | null;
            /** @description Ações que quem chama pode executar agora. COMPLETE_WITH_REPORT (enviar o laudo) aparece ao avaliador em todo ACCEPTED, mas o envio só é aceito a partir do startsAt */
            availableActions: components["schemas"]["AppointmentAction"][];
            /** Format: date-time */
            createdAt: string;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            myRole: "INSPECTOR";
            /** @description Preço pago pelo comprador, em centavos */
            priceCents: number;
            /** @description Comissão da plataforma em pontos-base, congelada na criação */
            platformFeeBps: number;
            /** @description Comissão da plataforma em centavos */
            platformFeeCents: number;
            /** @description Repasse ao avaliador em centavos (preço - comissão) */
            inspectorPayoutCents: number;
        };
        CreateAppointmentDto: {
            /**
             * Format: uuid
             * @description Id do anúncio (precisa estar ACTIVE)
             */
            listingId: string;
            /**
             * Format: uuid
             * @description Id do perfil do avaliador, como em GET /inspectors
             */
            inspectorProfileId: string;
            /**
             * @description Início da avaliação em ISO 8601 com fuso (Z ou ±hh:mm)
             * @example 2030-01-10T14:00:00.000Z
             */
            startsAt: string;
        };
        /**
         * @description Papel de um usuário num agendamento.
         * @enum {string}
         */
        AppointmentParticipant: "BUYER" | "SELLER" | "INSPECTOR";
        /**
         * @description Ordem da lista de agendamentos.
         * @enum {string}
         */
        AppointmentSort: "RECENT" | "STARTS_AT_ASC";
        PaginatedAppointmentsResponseDto: {
            /** @description Cada item vem no formato do seu papel naquele agendamento (myRole) */
            items: components["schemas"]["AppointmentResponseDto"][];
            total: number;
            page: number;
            limit: number;
        };
        /**
         * @description Item avaliado no laudo. A lista pode crescer; trate valor desconhecido sem quebrar.
         * @enum {string}
         */
        InspectionItem: "ENGINE" | "BODYWORK_PAINT" | "SUSPENSION_BRAKES" | "DOCUMENTS";
        /**
         * @description Resultado de um item do laudo. A lista pode crescer; trate valor desconhecido sem quebrar.
         * @enum {string}
         */
        InspectionResult: "OK" | "ATTENTION" | "PROBLEM";
        InspectionReportItemDto: {
            item: components["schemas"]["InspectionItem"];
            result: components["schemas"]["InspectionResult"];
            /** @description Observação do item: obrigatória em ATTENTION e PROBLEM; em OK é opcional, e ausente, null ou vazia vira null */
            note?: string | null;
        };
        SubmitInspectionReportDto: {
            /** @description Um de cada item avaliado, em qualquer ordem, sem repetir */
            items: components["schemas"]["InspectionReportItemDto"][];
            /** @description Parecer final do avaliador */
            conclusion: string;
        };
        InspectionReportItemResponseDto: {
            item: components["schemas"]["InspectionItem"];
            result: components["schemas"]["InspectionResult"];
            note: string | null;
        };
        InspectionReportResponseDto: {
            /** Format: uuid */
            appointmentId: string;
            /** @description Os itens avaliados, sempre na ordem do enum InspectionItem */
            items: components["schemas"]["InspectionReportItemResponseDto"][];
            conclusion: string;
            /** Format: date-time */
            submittedAt: string;
        };
        AppointmentResponseDto: components["schemas"]["BuyerAppointmentResponseDto"] | components["schemas"]["SellerAppointmentResponseDto"] | components["schemas"]["InspectorAppointmentResponseDto"];
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    registerUser: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RegisterDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserResponseDto"];
                };
            };
            /** @description Dados inválidos (lista em errors) ou corpo malformado */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description E-mail já cadastrado */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 5 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    login: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoginDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    /** @description Cookie de sessão com o JWT: HttpOnly, SameSite=Strict, Path=/, sem Domain e com Max-Age igual à duração do token. Nome __Host-carcheck_session, com Secure; em desenvolvimento em http (COOKIE_SECURE=false), carcheck_session, sem Secure */
                    "Set-Cookie"?: string;
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LoginResponseDto"];
                };
            };
            /** @description Dados inválidos (lista em errors) ou corpo malformado */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description E-mail ou senha inválidos */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 5 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    logout: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Cookie de sessão apagado (responde igual sem cookie ou com cookie inválido). Não revoga o token */
            204: {
                headers: {
                    /** @description O cookie de sessão vazio e vencido, com o mesmo nome e os mesmos atributos do login */
                    "Set-Cookie"?: string;
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    getCurrentUser: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CurrentUserResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    requestEmailVerification: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Um link novo vai ser enviado ao e-mail da conta, e os anteriores deixam de valer */
            204: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description O e-mail já está confirmado (EMAIL_ALREADY_VERIFIED), ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 5 requisições por minuto por IP. Há também limites por conta: um link há menos de um minuto (LINK_REQUEST_TOO_SOON) ou links demais em 24 horas (LINK_REQUEST_DAILY_LIMIT) */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    confirmEmailVerification: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ConfirmEmailVerificationDto"];
            };
        };
        responses: {
            /** @description E-mail confirmado (ou a conta já estava confirmada). Não abre sessão */
            204: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Dados inválidos (lista em errors), corpo malformado ou link que não vale mais (LINK_INVALID) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description O link é de outra conta (LINK_FROM_ANOTHER_ACCOUNT) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 5 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    requestPasswordReset: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RequestPasswordResetDto"];
            };
        };
        responses: {
            /** @description Pedido recebido. Responde igual quando o e-mail não tem conta ou a conta já pediu links demais */
            204: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Dados inválidos (lista em errors) ou corpo malformado */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 5 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    resetPassword: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ResetPasswordDto"];
            };
        };
        responses: {
            /** @description Senha trocada, e todos os logins abertos da conta deixam de valer. Não abre sessão */
            204: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Dados inválidos (lista em errors), corpo malformado ou link que não vale mais (LINK_INVALID) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 5 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    getPersonalData: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Os dados da própria conta, ou os dois campos null se ela ainda não salvou */
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PersonalDataResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    savePersonalData: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SavePersonalDataDto"];
            };
        };
        responses: {
            /** @description CPF e data de nascimento salvos. Não há rota para mudar */
            201: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PersonalDataResponseDto"];
                };
            };
            /** @description Dados inválidos (lista em errors), corpo malformado ou menor de 18 anos (UNDERAGE) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description E-mail da conta sem confirmação (EMAIL_NOT_VERIFIED) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description A conta já salvou os dados (PERSONAL_DATA_ALREADY_SAVED) ou o CPF já está em outra conta (CPF_ALREADY_REGISTERED) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 5 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    requestPhoneCode: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RequestPhoneCodeDto"];
            };
        };
        responses: {
            /** @description Código enviado por SMS, válido por 10 minutos. Os códigos anteriores deixam de valer */
            204: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Celular inválido (lista em errors) ou corpo malformado */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description E-mail da conta sem confirmação (EMAIL_NOT_VERIFIED) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description O celular já é o confirmado desta conta (PHONE_ALREADY_CONFIRMED) ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 5 requisições por minuto por IP. Há também um código por minuto por conta (PHONE_CODE_TOO_SOON) e 5 códigos em 24 horas, da conta ou para o mesmo celular (PHONE_CODE_DAILY_LIMIT) */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description O SMS não saiu (SMS_SEND_FAILED): não há provedor de SMS ou o envio falhou. Um pedido que falhou no envio conta nos limites */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    confirmPhone: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ConfirmPhoneDto"];
            };
        };
        responses: {
            /** @description Celular confirmado. Se a conta já tinha um, o novo o substitui */
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PhoneResponseDto"];
                };
            };
            /** @description Código inválido (lista em errors), corpo malformado, código errado (PHONE_CODE_INVALID) ou código que não vale mais (PHONE_CODE_EXPIRED): vencido, usado, trocado por outro ou com 5 erros */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description O celular já está confirmado em outra conta (PHONE_ALREADY_REGISTERED) ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 5 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    getPhone: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description O celular confirmado da própria conta */
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PhoneResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    listInspectors: {
        parameters: {
            query?: {
                page?: number;
                limit?: number;
                /** @description Cidade do avaliador. Compara o texto inteiro, sem diferenciar maiúsculas, e o acento conta ("Sao Paulo" não acha "São Paulo"). Os espaços das pontas são ignorados, e um valor só com espaços não filtra */
                city?: string;
                /** @description Sigla da UF (uma das 27). Espaços nas pontas e minúsculas são normalizados ("sp" vira "SP") */
                state?: components["schemas"]["BrazilianState"];
                /** @description Ordem da lista: RECENT traz os perfis mais recentes primeiro; PRICE_ASC, o menor preço base primeiro */
                sort?: components["schemas"]["InspectorSort"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Avaliadores que podem receber pedido (verificados, com endereço e com preço base a partir de MIN_INSPECTION_PRICE_CENTS), paginados */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaginatedInspectorsResponseDto"];
                };
            };
            /** @description Paginação inválida (page de 1 a 200, limit de 1 a 50), city com mais de 100 caracteres, state fora das 27 UFs ou sort fora de InspectorSort */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    getMyInspectorProfile: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Perfil do avaliador com o endereço completo, a comissão atual e o repasse estimado */
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyInspectorProfileResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description "Sem permissão para esta ação": o usuário não tem a role INSPECTOR */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Perfil de avaliador não encontrado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    createMyInspectorProfile: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateInspectorProfileDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InspectorResponseDto"];
                };
            };
            /** @description Dados inválidos ou preço base abaixo de MIN_INSPECTION_PRICE_CENTS */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description E-mail da conta sem confirmação (EMAIL_NOT_VERIFIED) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description "Você já possui perfil de avaliador", ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    updateMyInspectorProfile: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateInspectorProfileDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InspectorResponseDto"];
                };
            };
            /** @description Dados inválidos ("city, state e address precisam ser enviados juntos" quando só parte deles vem no corpo) ou basePriceCents (quando enviado) abaixo de MIN_INSPECTION_PRICE_CENTS */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description "Sem permissão para esta ação": o usuário não tem a role INSPECTOR */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Perfil de avaliador não encontrado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    listInspectorAvailableSlots: {
        parameters: {
            query?: {
                /** @description Primeiro dia da consulta (aaaa-mm-dd), no horário de Brasília. Ausente ou antes do primeiro dia em que o pedido é possível, vale esse primeiro dia, e o intervalo inteiro anda junto. Depois do último dia possível (horizonte de 60 dias), é 400 */
                from?: string;
                /** @description Quantos dias consultar a partir de from. O intervalo termina no último dia possível quando passa do horizonte */
                days?: number;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Horários livres do avaliador, só os livres e em ordem, na grade de Brasília (segunda a sábado, das 8h às 18h), com a antecedência mínima e o horizonte de 60 dias do pedido. "Livre" vale para o horário e o avaliador: o POST /appointments ainda confere o comprador, o anúncio e o pedido duplicado, e pode recusar um horário desta lista */
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AvailableSlotsResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid; parâmetros inválidos (from no formato aaaa-mm-dd e com uma data que existe, e days de 1 a 14); INVALID_SCHEDULE quando from está além do horizonte de 60 dias */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Avaliador não encontrado (ou ainda não verificado) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Avaliador com preço abaixo do mínimo (INSPECTOR_UNAVAILABLE) ou sem endereço cadastrado (INSPECTOR_ADDRESS_MISSING), os mesmos erros do POST /appointments */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    getInspector: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InspectorResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Avaliador não encontrado (ou ainda não verificado) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    listInspectorsForAdmin: {
        parameters: {
            query: {
                page?: number;
                limit?: number;
                /** @description PENDING: sem verificação, do perfil mais antigo para o mais novo. VERIFIED: verificados, do mais novo para o mais antigo */
                status: components["schemas"]["AdminInspectorStatus"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Perfis com o status pedido, paginados */
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaginatedAdminInspectorsResponseDto"];
                };
            };
            /** @description status ausente ou fora de AdminInspectorStatus, ou paginação inválida (page de 1 a 200, limit de 1 a 50) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description "Sem permissão para esta ação": o usuário não tem a role ADMIN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    verifyInspector: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description O perfil verificado; o avaliador é avisado por e-mail */
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminInspectorResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description "Sem permissão para esta ação": o usuário não tem a role ADMIN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Avaliador não encontrado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description "Este avaliador já está verificado" (INVALID_STATE), ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    unverifyInspector: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description O perfil sem verificação; os agendamentos já aceitos continuam */
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminInspectorResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description "Sem permissão para esta ação": o usuário não tem a role ADMIN */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Avaliador não encontrado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description "Este avaliador não está verificado" (INVALID_STATE), ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    listListings: {
        parameters: {
            query?: {
                page?: number;
                limit?: number;
                brand?: string;
                city?: string;
                /** @description Sigla da UF (uma das 27). Espaços nas pontas e minúsculas são normalizados ("sp" vira "SP") */
                state?: components["schemas"]["BrazilianState"];
                /** @description Preço mínimo em centavos */
                minPriceCents?: number;
                /** @description Preço máximo em centavos */
                maxPriceCents?: number;
                /** @description Ano do veículo, de 1950 até o ano atual + 1 */
                minYear?: number;
                /** @description Ano do veículo, de 1950 até o ano atual + 1 */
                maxYear?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaginatedListingsResponseDto"];
                };
            };
            /** @description Filtros inválidos (lista em errors): UF fora das 27, page de 1 a 200, limit de 1 a 50, faixas de preço e ano */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    createListing: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateListingDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyListingResponseDto"];
                };
            };
            /** @description Dados inválidos (lista em errors) ou corpo malformado */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description E-mail da conta sem confirmação (EMAIL_NOT_VERIFIED) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    listMyListings: {
        parameters: {
            query?: {
                page?: number;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Anúncios do usuário, sem os arquivados, paginados */
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaginatedMyListingsResponseDto"];
                };
            };
            /** @description Paginação inválida (page de 1 a 200, limit de 1 a 50) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    getMyListing: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyListingResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio não encontrado (também quando é de outro usuário ou está arquivado) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    getListing: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ListingResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio não encontrado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    archiveListing: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Anúncio arquivado (status ARCHIVED); não é apagado do banco. Os agendamentos em aberto do anúncio (AWAITING_SELLER, REQUESTED, ACCEPTED, AWAITING_PAYMENT) são cancelados (CANCELLED, endedBy SELLER). */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Este anúncio não pertence a você */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio não encontrado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio já arquivado, ou o status mudou durante a requisição, ou há avaliação paga em andamento (agendamento PAID), ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    updateListing: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateListingDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyListingResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid, ou dados inválidos (inclusive enviar status, que muda só pelas rotas de transição) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Este anúncio não pertence a você */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio não encontrado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio arquivado não pode ser alterado */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    pauseListing: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Anúncio pausado (ACTIVE → PAUSED). Os agendamentos em aberto do anúncio (AWAITING_SELLER, REQUESTED, ACCEPTED, AWAITING_PAYMENT) são cancelados (CANCELLED, endedBy SELLER). */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyListingResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Este anúncio não pertence a você */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio não encontrado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Ação não permitida no status atual do anúncio, ou o status mudou durante a requisição, ou há avaliação paga em andamento (agendamento PAID), ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    activateListing: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Anúncio reativado (PAUSED → ACTIVE) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyListingResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Este anúncio não pertence a você */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio não encontrado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Ação não permitida no status atual do anúncio, ou o status mudou durante a requisição, ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    markListingSold: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Anúncio marcado como vendido (ACTIVE ou PAUSED → SOLD). Os agendamentos em aberto do anúncio (AWAITING_SELLER, REQUESTED, ACCEPTED, AWAITING_PAYMENT) são cancelados (CANCELLED, endedBy SELLER). */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyListingResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Este anúncio não pertence a você */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio não encontrado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Ação não permitida no status atual do anúncio, ou o status mudou durante a requisição, ou há avaliação paga em andamento (agendamento PAID), ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    uploadListingPhoto: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /**
                     * Format: binary
                     * @description Uma imagem JPEG, PNG ou WebP, sem outros campos no corpo
                     */
                    file: string;
                };
            };
        };
        responses: {
            /** @description Foto gravada no fim da lista do anúncio */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyListingResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid, arquivo ausente ou campo errado (lista em errors), multipart malformado (INVALID_BODY) ou imagem recusada (INVALID_PHOTO) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Este anúncio não pertence a você */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio não encontrado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio arquivado não pode ser alterado, ou o anúncio já tem o máximo de fotos (PHOTO_LIMIT_REACHED), ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Arquivo muito grande: no máximo 10 MB */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: esta rota recebe multipart/form-data. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 30 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    reorderListingPhotos: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReorderListingPhotosDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyListingResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid, dados inválidos (lista em errors): lista ausente, mais de 10 ids, id repetido ou que não é uuid; ou corpo malformado (INVALID_BODY) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Este anúncio não pertence a você */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio não encontrado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio arquivado não pode ser alterado, ou as fotos mudaram (STATE_CHANGED), ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    deleteListingPhoto: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                photoId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Foto apagada */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Este anúncio não pertence a você */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio não encontrado, ou a foto não é deste anúncio (PHOTO_NOT_FOUND) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio arquivado não pode ser alterado, ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    getPhoto: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                photoId: string;
                variant: components["schemas"]["PhotoVariant"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description A imagem. Pública: quem tem o endereço vê, em qualquer status do anúncio */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/webp": string;
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid, ou variante inválida (lista em errors) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Foto não encontrada */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 1000 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    listAppointments: {
        parameters: {
            query?: {
                /** @description Só os agendamentos em que você tem este papel */
                as?: components["schemas"]["AppointmentParticipant"];
                status?: components["schemas"]["AppointmentStatus"];
                /** @description Só os agendamentos que começam (startsAt) neste instante ou depois. Data e hora com fuso: aaaa-mm-ddThh:mm:ss (.sss opcional), terminada em Z ou ±hh:mm, com ano de 1900 a 2099. Na URL, o + do fuso vai codificado como %2B (sem isso vira espaço e responde 400) */
                startsFrom?: string;
                /** @description Só os agendamentos que começam (startsAt) antes deste instante. Com startsFrom, precisa ser posterior a ele. Data e hora com fuso: aaaa-mm-ddThh:mm:ss (.sss opcional), terminada em Z ou ±hh:mm, com ano de 1900 a 2099. Na URL, o + do fuso vai codificado como %2B (sem isso vira espaço e responde 400) */
                startsBefore?: string;
                /** @description Ordem da lista: RECENT traz os pedidos criados mais recentemente primeiro; STARTS_AT_ASC ordena pelo horário da avaliação (startsAt), do mais cedo ao mais tarde */
                sort?: components["schemas"]["AppointmentSort"];
                page?: number;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaginatedAppointmentsResponseDto"];
                };
            };
            /** @description Filtros inválidos (lista em errors): as, status, page, limit <= 50, sort, startsFrom e startsBefore (data e hora com fuso, ano de 1900 a 2099) ou startsFrom que não é anterior a startsBefore */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    createAppointment: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateAppointmentDto"];
            };
        };
        responses: {
            /** @description Pedido criado (AWAITING_SELLER: aguarda a aprovação do vendedor); quem pede vira o comprador */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BuyerAppointmentResponseDto"];
                };
            };
            /** @description Dados inválidos (inclusive campos não permitidos como status, preço, comprador ou vendedor), antecedência mínima ou horizonte de 60 dias, ou corpo malformado */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description E-mail da conta sem confirmação (EMAIL_NOT_VERIFIED), ou agendar no próprio anúncio, ou consigo mesmo como avaliador */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Anúncio não encontrado (ou não ACTIVE), ou avaliador não encontrado (ou não verificado) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Avaliador indisponível para o anúncio, preço abaixo do mínimo, avaliador sem endereço cadastrado, horário ocupado ou pedido em andamento duplicado, ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 10 requisições por minuto por IP. Há também um limite por conta: 10 pedidos em 24 horas, em qualquer estado (APPOINTMENT_DAILY_LIMIT). */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    getAppointment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Formato conforme o seu papel (myRole) */
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AppointmentResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Agendamento não encontrado (ou você não participa dele) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    acceptAppointmentAsSeller: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Aprovado pelo vendedor (AWAITING_SELLER → REQUESTED): o pedido segue para o avaliador, com prazo próprio contado da aprovação */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SellerAppointmentResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Você não pode aprovar este agendamento (só o vendedor) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Agendamento não encontrado (ou você não participa dele) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Estado não permite (só em AWAITING_SELLER), prazo expirado ou estado mudou, ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    declineAppointmentAsSeller: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Recusado pelo vendedor, sem motivo (AWAITING_SELLER → DECLINED, endedBy SELLER) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SellerAppointmentResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Você não pode recusar este agendamento (só o vendedor) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Agendamento não encontrado (ou você não participa dele) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Estado não permite (só em AWAITING_SELLER), prazo expirado ou estado mudou, ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    acceptAppointment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Aceito (REQUESTED → ACCEPTED): agendamento confirmado, sem prazo; ocupa o horário do avaliador */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InspectorAppointmentResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Você não pode aceitar este agendamento (só o avaliador) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Agendamento não encontrado (ou você não participa dele) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Estado não permite, prazo expirado, perfil não verificado, estado mudou ou horário não está mais disponível, ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    declineAppointment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Recusado pelo avaliador (REQUESTED → DECLINED, endedBy INSPECTOR) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InspectorAppointmentResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Você não pode recusar este agendamento (só o avaliador) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Agendamento não encontrado (ou você não participa dele) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Estado não permite, prazo expirado ou estado mudou, ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    cancelAppointment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Cancelado (antes do pagamento); formato conforme o seu papel */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AppointmentResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Agendamento não encontrado (ou você não participa dele) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Estado não permite (ex.: já pago ou encerrado, ou o vendedor em AWAITING_SELLER, que recusa em vez de cancelar), prazo expirado ou estado mudou, ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    getAppointmentReport: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description O laudo, igual para os três participantes */
            200: {
                headers: {
                    /** @description no-store: a resposta não deve ser guardada em cache */
                    "Cache-Control"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InspectionReportResponseDto"];
                };
            };
            /** @description Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Agendamento não encontrado (ou você não participa dele), ou laudo ainda não enviado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
    submitAppointmentReport: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SubmitInspectionReportDto"];
            };
        };
        responses: {
            /** @description Laudo enviado (ACCEPTED → COMPLETED); não pode ser alterado depois */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InspectorAppointmentResponseDto"];
                };
            };
            /** @description Dados inválidos (lista em errors), corpo malformado ou Identificador inválido: o id precisa ser uuid */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Token ausente, inválido ou expirado, ou token válido de uma conta que não existe mais ou que trocou a senha */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Você não pode enviar o laudo deste agendamento (só o avaliador) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Agendamento não encontrado (ou você não participa dele) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Estado não permite (só em ACCEPTED), envio antes do início da avaliação ou estado mudou, ou "Conflito ao processar, tente novamente" (conflito de transação no banco; repita a requisição) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Corpo da requisição muito grande (acima de 100kb) */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Formato da requisição não suportado: Content-Type diferente de application/json ou application/x-www-form-urlencoded, ou Content-Encoding/charset não suportado. Vem antes da autenticação */
            415: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Muitas requisições. Tente novamente em instantes. Limite: 100 requisições por minuto por IP. */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
            /** @description Erro interno do servidor */
            500: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponseDto"];
                };
            };
        };
    };
}
