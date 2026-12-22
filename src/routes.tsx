import {
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useParams,
} from 'react-router-dom';

import { AuthGuard, AuthProvider } from '@/app/auth';
import {
  AdminsPage,
  AirPurchasesPage,
  AnalyticsPage,
  AuthCallbackPage,
  AuthNewPage,
  AuthPage,
  BatchImageDetailsPage,
  BatchImagesPage,
  BroadcastPage,
  CampaignsPage,
  CasinoAccessGate,
  CasinoAnalyticsPage,
  CasinoChatDetailsPage,
  CasinoChatsPage,
  CharacterDetailsPage,
  CharacterImagesPage,
  CharacterImagesVectorSearchPage,
  CharactersPage,
  ChatDetailsPage,
  ChatsPage,
  CohortRevenuePage,
  ConfigPage,
  ConfirmEmailPage,
  CustomCharacterCreatePage,
  CustomCharacterDetailsPage,
  CustomCharactersPage,
  CustomersPage,
  DatasetDetailsPage,
  DatasetsPage,
  EmailBroadcastPage,
  FirstPurchaseOfferPage,
  ForgotPasswordPage,
  GenerateImagePage,
  GenerationDetailsPage,
  GenerationsPage,
  GfAnalyticsPage,
  GfChatPage,
  GfChatsPage,
  GiftDetailsPage,
  GiftsPage,
  LogsPage,
  LorasPage,
  OfChatPage,
  OfChatsPage,
  OfPersonsPage,
  OutfitCreatePage,
  OutfitsPage,
  PaymentsPage,
  PlansPage,
  PoseCreatePage,
  PosesPage,
  PoseUpdatePage,
  PostAnalyticsPage,
  PostsPage,
  ProductPage,
  ProductRedirect,
  ProfilePage,
  PromptCreatePage,
  PromptsPage,
  PromptUpdatePage,
  ResetPasswordPage,
  RvbGenerationDetailsPage,
  RvbGenerationsPage,
  RvbPaymentsPage,
  RvbPlansPage,
  RvbUserDetailsPage,
  RvbUsersPage,
  ScenarioGenCreatePage,
  ScenarioGenDetailsPage,
  ScenarioGenPage,
  SceneCreatePage,
  ScenesPage,
  UiKitPage,
  UserDetailsPage,
  UsersPage,
  UserTypeCreatePage,
  UserTypesPage,
  UserTypeUpdatePage,
  VideoDetailsPage,
  VideoPromptCreatePage,
  VideoPromptsPage,
  VideoPromptUpdatePage,
  VideosPage,
  VoicesPage,
  WebPaymentsPage,
  WebPlansPage,
  WebStubPage,
  WebUserDetailsPage,
  WebUsersPage,
} from '@/pages';

function CharacterImageDrawerRedirect() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);

  if (id) {
    searchParams.set('imageId', id);
  }

  const search = searchParams.toString();
  return <Navigate to={`/character-images${search ? `?${search}` : ''}`} replace />;
}

/** The old page of a scene or an outfit: now a drawer over the list. */
function PresetDrawerRedirect({ path }: { path: string }) {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);

  if (id) {
    searchParams.set('presetId', id);
  }

  return <Navigate to={`${path}?${searchParams.toString()}`} replace />;
}

function AuthProviderRoute() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}

const isX = import.meta.env.VITE_IS_X === 'true';
const isCampaigns = import.meta.env.VITE_CAMPAIGNS === 'true';

const casinoRoutes = isX ? (
  <Route path="/casino" element={<CasinoAccessGate />}>
    <Route index element={<CasinoChatsPage />} />
    <Route path="chats/:id" element={<CasinoChatDetailsPage />} />
    <Route path="analytics" element={<CasinoAnalyticsPage />} />
    <Route path="*" element={<Navigate to="/casino" replace />} />
  </Route>
) : (
  <Route path="/casino/*" element={<Navigate to="/" replace />} />
);

export function AppRoutes() {
  if (isCampaigns) {
    return (
      <Routes>
        {casinoRoutes}
        <Route path="/" element={<CampaignsPage />} />
      </Routes>
    );
  }

  return (
    <Routes>
      {casinoRoutes}
      <Route element={<AuthProviderRoute />}>
        <Route path="/auth" element={isX ? <AuthNewPage /> : <AuthPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/auth/confirm" element={<ConfirmEmailPage />} />
        <Route path="/auth/forgot" element={<ForgotPasswordPage />} />
        <Route path="/auth/reset" element={<ResetPasswordPage />} />
        <Route element={<AuthGuard />}>
          <Route path="/" element={<AnalyticsPage />} />
          <Route
            path="/analytics/cohort-revenue"
            element={<CohortRevenuePage />}
          />
          <Route
            path="/analytics/active-users"
            element={<ProductRedirect section="active-users" />}
          />
          <Route
            path="/analytics/scenarios"
            element={<ProductRedirect section="scenarios" />}
          />
          <Route path="/ui" element={<UiKitPage />} />
          <Route path="/characters" element={<CharactersPage />} />
          <Route path="/characters/:id" element={<CharacterDetailsPage />} />
          <Route
            path="/custom-characters/new"
            element={<CustomCharacterCreatePage />}
          />
          <Route
            path="/custom-characters/:id"
            element={<CustomCharacterDetailsPage />}
          />
          <Route path="/custom-characters" element={<CustomCharactersPage />} />
          <Route path="/air-purchases" element={<AirPurchasesPage />} />
          <Route path="/payments" element={<PaymentsPage />} />
          {isX ? (
            <Route path="/customers" element={<CustomersPage />} />
          ) : null}
          <Route path="/character-images" element={<CharacterImagesPage />} />
          <Route
            path="/character-images/vector-search"
            element={<CharacterImagesVectorSearchPage />}
          />
          <Route
            path="/character-images/:id"
            element={<CharacterImageDrawerRedirect />}
          />
          <Route path="/admins" element={<AdminsPage />} />
          <Route path="/broadcast" element={<BroadcastPage />} />
          <Route path="/batch-images" element={<BatchImagesPage />} />
          <Route
            path="/batch-images/:id"
            element={<BatchImageDetailsPage />}
          />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/users/:id" element={<UserDetailsPage />} />
          <Route path="/user-types" element={<UserTypesPage />} />
          <Route path="/user-types/new" element={<UserTypeCreatePage />} />
          <Route path="/user-types/:id" element={<UserTypeUpdatePage />} />
          <Route path="/product" element={<ProductPage />} />
          <Route
            path="/user-progress"
            element={<ProductRedirect section="user-progress" />}
          />
          <Route
            path="/activations"
            element={<ProductRedirect section="activations" />}
          />
          <Route
            path="/conversions"
            element={<ProductRedirect section="conversions" />}
          />
          <Route path="/web/users" element={<WebUsersPage />} />
          <Route path="/web/users/:id" element={<WebUserDetailsPage />} />
          <Route path="/web/chats" element={<WebStubPage title="Chats" />} />
          <Route path="/web/plans" element={<WebPlansPage />} />
          <Route path="/web/payments" element={<WebPaymentsPage />} />
          <Route
            path="/web/email-broadcast"
            element={<EmailBroadcastPage />}
          />
          <Route path="/web/config" element={<ConfigPage scope="web" />} />
          {isX ? (
            <>
              <Route path="/rvb/users" element={<RvbUsersPage />} />
              <Route path="/rvb/users/:id" element={<RvbUserDetailsPage />} />
              <Route path="/rvb/generations" element={<RvbGenerationsPage />} />
              <Route
                path="/rvb/generations/:id"
                element={<RvbGenerationDetailsPage />}
              />
              <Route path="/rvb/payments" element={<RvbPaymentsPage />} />
              <Route path="/rvb/plans" element={<RvbPlansPage />} />
            </>
          ) : null}
          <Route path="/chats" element={<ChatsPage />} />
          <Route path="/chats/:id" element={<ChatDetailsPage />} />
          <Route path="/generations/new" element={<GenerateImagePage />} />
          <Route path="/generations" element={<GenerationsPage />} />
          <Route path="/generations/:id" element={<GenerationDetailsPage />} />
          <Route path="/gifts" element={<GiftsPage />} />
          <Route path="/gifts/:id" element={<GiftDetailsPage />} />
          <Route path="/voices" element={<VoicesPage />} />
          <Route path="/datasets" element={<DatasetsPage />} />
          <Route path="/datasets/:id" element={<DatasetDetailsPage />} />
          <Route path="/videos" element={<VideosPage />} />
          <Route path="/videos/:id" element={<VideoDetailsPage />} />
          <Route path="/logs" element={<LogsPage />} />
          <Route path="/loras" element={<LorasPage />} />
          <Route path="/poses" element={<PosesPage />} />
          <Route path="/poses/new" element={<PoseCreatePage />} />
          <Route path="/poses/:id" element={<PoseUpdatePage />} />
          <Route path="/video-prompts" element={<VideoPromptsPage />} />
          <Route path="/video-prompts/new" element={<VideoPromptCreatePage />} />
          <Route path="/video-prompts/:id" element={<VideoPromptUpdatePage />} />
          <Route path="/scenes" element={<ScenesPage />} />
          <Route path="/scenes/new" element={<SceneCreatePage />} />
          <Route
            path="/scenes/:id"
            element={<PresetDrawerRedirect path="/scenes" />}
          />
          <Route path="/outfits" element={<OutfitsPage />} />
          <Route path="/outfits/new" element={<OutfitCreatePage />} />
          <Route
            path="/outfits/:id"
            element={<PresetDrawerRedirect path="/outfits" />}
          />
          <Route path="/posts/analytics" element={<PostAnalyticsPage />} />
          <Route path="/posts" element={<PostsPage />} />
          <Route path="/prompts" element={<PromptsPage />} />
          <Route path="/prompts/new" element={<PromptCreatePage />} />
          <Route path="/prompts/:id" element={<PromptUpdatePage />} />
          <Route path="/scenario-gen" element={<ScenarioGenPage />} />
          <Route path="/scenario-gen/new" element={<ScenarioGenCreatePage />} />
          <Route path="/scenario-gen/:id" element={<ScenarioGenDetailsPage />} />
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/config" element={<ConfigPage scope="tg" />} />
          {!isX ? (
            <Route
              path="/offers/first-purchase"
              element={<FirstPurchaseOfferPage />}
            />
          ) : null}
          <Route path="/gf/chats" element={<GfChatsPage />} />
          <Route path="/gf/analytics" element={<GfAnalyticsPage />} />
          <Route path="/gf/chats/:id" element={<GfChatPage />} />
          {isX ? (
            <>
              <Route path="/of/chats" element={<OfChatsPage />} />
              <Route path="/of/chats/:id" element={<OfChatPage />} />
              <Route path="/of/persons" element={<OfPersonsPage />} />
            </>
          ) : null}
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>
    </Routes>
  );
}
