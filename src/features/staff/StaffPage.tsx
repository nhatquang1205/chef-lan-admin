import { useSearchParams } from 'react-router'
import PageHeader from '@/components/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import GroupsTab from './GroupsTab'
import StaffTab from './StaffTab'

export default function StaffPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') === 'groups' ? 'groups' : 'staff'

  return (
    <>
      <PageHeader title="Nhân viên" />
      <Tabs value={tab} onValueChange={(next) => setSearchParams(next === 'staff' ? {} : { tab: next }, { replace: true })}>
        <TabsList>
          <TabsTrigger value="staff">Nhân viên</TabsTrigger>
          <TabsTrigger value="groups">Nhóm quyền</TabsTrigger>
        </TabsList>
        <p className="text-sm text-muted-foreground">
          Thay đổi nhóm hoặc quyền có hiệu lực khi nhân viên làm mới phiên, tối đa 15 phút.
        </p>
        <TabsContent value="staff" className="pt-2">
          <StaffTab />
        </TabsContent>
        <TabsContent value="groups" className="pt-2">
          <GroupsTab />
        </TabsContent>
      </Tabs>
    </>
  )
}
