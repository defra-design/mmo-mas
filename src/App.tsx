import StartConsultationTask from './components/tasks/StartConsultationTask';
// src/App.tsx
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { BrowserRouter as Router, Routes, Route, useParams } from 'react-router-dom';
import Shell, { reviewAssessNavGroups } from './components/Shell';
import IndexPage from './components/IndexPage';
import ListView from './components/ListView';
import CaseView from './components/CaseView';
import MarineLicenceListView from './components/MarineLicenceListView';
import MarineCaseSummary from './components/MarineCaseSummary';
import SiteCheckTask from './components/tasks/SiteCheckTask';
import WfdTask from './components/tasks/WfdTask';
import MarinePlanPolicyTask from './components/tasks/MarinePlanPolicyTask';
import PrepForConsulteeTask from './components/tasks/PrepForConsulteeTask';
import PrepForConsulteeConsultee from './components/tasks/PrepForConsulteeConsultee';
import OrganisationForm from './components/OrganisationForm';
import PublicRegisterTask from './components/tasks/PublicRegisterTask';
import ExtendClosingDateTask from './components/tasks/ExtendClosingDateTask';
import ConsultationExtensionRecord from './components/tasks/ConsultationExtensionRecord';
import SiteNoticeTask from './components/tasks/SiteNoticeTask';
import ReviewPublicNoticeEvidenceTask from './components/tasks/ReviewPublicNoticeEvidenceTask';
import PublicNoticeEvidenceLocationTask from './components/tasks/PublicNoticeEvidenceLocationTask';
import ReviewConsultationResponsesTask from './components/tasks/ReviewConsultationResponsesTask';
import ConsultationResponseRecord from './components/tasks/ConsultationResponseRecord';
import PublicCommentRecord from './components/tasks/PublicCommentRecord';
import CommentThemeRecord from './components/tasks/CommentThemeRecord';
import SummariseConsultationTask from './components/tasks/SummariseConsultationTask';
import RecordDecisionTask from './components/tasks/RecordDecisionTask';
import { TaskProvider } from './context/TaskContext';
import caseEntity from './config/entities/case.json';
import caseData from './mock-data/cases.json';
import marineLicenceEntity from './config/entities/marine-licence-case.json';
import marineLicenceData from './mock-data/marine-licence-cases.json';

function App() {
  return (
    <FluentProvider theme={webLightTheme}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        <Router basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
          <TaskProvider>
            <Routes>
              {/* Clean index page without Shell */}
              <Route path="/" element={<IndexPage />} />

              {/* Proof of concept journey */}
              <Route
                path="/proof-of-concept"
                element={
                  <Shell>
                    <ListView
                      entityConfig={caseEntity}
                      items={caseData}
                      title="Active cases"
                      view="active"
                    />
                  </Shell>
                }
              />
              <Route
                path="/cases/:caseId"
                element={
                  <Shell>
                    <CaseViewWrapper />
                  </Shell>
                }
              />

              {/* Receive and assess journey */}
              <Route
                path="/receive-assess"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineLicenceListView
                      entityConfig={marineLicenceEntity}
                      items={marineLicenceData}
                      title="Marine licence cases"
                    />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <MarineCaseSummary caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/site-check"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <SiteCheckTask caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/wfd"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <WfdTask caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/prep-for-consultee"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <PrepForConsulteeTask caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/prep-for-consultee/consultees/:consulteeId"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <PrepForConsulteeConsultee caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/organisations/:organisationId"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <OrganisationForm caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/public-register"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <PublicRegisterTask caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/start-consultation"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <StartConsultationTask caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/extend-closing-date"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <ExtendClosingDateTask caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/extend-closing-date/extensions/:extensionId"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <ConsultationExtensionRecord caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/site-notice"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <SiteNoticeTask caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/review-public-notice-evidence"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <ReviewPublicNoticeEvidenceTask caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/review-public-notice-evidence/locations/:locationNumber"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <PublicNoticeEvidenceLocationTask key={id} caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/review-consultation-responses"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <ReviewConsultationResponsesTask caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/review-consultation-responses/consultees/:consulteeId"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <ConsultationResponseRecord caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/review-consultation-responses/comments/:commentId"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <PublicCommentRecord caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/review-consultation-responses/themes/:themeId"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <CommentThemeRecord caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/summarise-consultation"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <SummariseConsultationTask caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/extend-summary-response-time"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <ExtendClosingDateTask caseId={id} kind="applicant" />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/extend-summary-response-time/extensions/:extensionId"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <ConsultationExtensionRecord caseId={id} kind="applicant" />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/record-decision"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <RecordDecisionTask caseId={id} />} />
                  </Shell>
                }
              />
              <Route
                path="/receive-assess/cases/:caseId/tasks/marine-plan-policies/:policyCode"
                element={
                  <Shell navGroups={reviewAssessNavGroups} selectedKey="marine-licence-cases">
                    <MarineCaseWrapper render={(id) => <MarinePlanPolicyTask caseId={id} />} />
                  </Shell>
                }
              />
            </Routes>
          </TaskProvider>
        </Router>
      </div>
    </FluentProvider>
  );
}

// Wrapper component to extract the caseId from URL params
function CaseViewWrapper() {
  const { caseId } = useParams<{ caseId: string }>();
  const decodedCaseId = caseId ? decodeURIComponent(caseId) : '';
  return <CaseView caseId={decodedCaseId} />;
}

// Shared wrapper that decodes the caseId for review-and-assess pages.
function MarineCaseWrapper({ render }: { render: (caseId: string) => JSX.Element }) {
  const { caseId } = useParams<{ caseId: string }>();
  const decodedCaseId = caseId ? decodeURIComponent(caseId) : '';
  return render(decodedCaseId);
}

export default App;
