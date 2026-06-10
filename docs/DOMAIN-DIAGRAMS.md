# Diagramas de dominio

## Operación principal

```mermaid
flowchart LR
  Tenant --> Branch
  Branch --> User
  Branch --> DiningTable
  Branch --> Product
  Branch --> Ingredient
  Branch --> Order
  User --> CashShift
  Order --> Payment
  Order --> KitchenTicket
  Order --> PrintJob
```

## Routing de estaciones

```mermaid
flowchart LR
  POS --> Order
  Order --> OrderItem
  OrderItem --> RoutingRule
  RoutingRule --> KitchenTicket
  RoutingRule --> BeverageTicket
  KitchenTicket --> KDS
  BeverageTicket --> BeverageStation
  KDS --> CustomerDisplay
  BeverageStation --> CustomerDisplay
```

## Inventario y producción

```mermaid
flowchart LR
  Product --> Recipe
  Recipe --> RecipeIngredient
  RecipeIngredient --> Ingredient
  Ingredient --> StockItem
  Ingredient --> InventoryMovement
  Recipe --> ProductionBatch
  ProductionBatch --> ProductionBatchInput
  ProductionBatch --> ProductionBatchOutput
```

## CRM, loyalty y reviews

```mermaid
flowchart LR
  Customer --> Order
  Customer --> LoyaltyAccount
  LoyaltyAccount --> LoyaltyTransaction
  LoyaltyAccount --> RewardRedemption
  Reward --> RewardRedemption
  ReviewCampaign --> CustomerReviewIntent
  ReviewCampaign --> ReviewReward
  CustomerReviewIntent --> Customer
  CustomerReviewIntent --> Order
```

## Integraciones mock

```mermaid
flowchart LR
  DeliveryHub --> UberEatsMockAdapter
  DeliveryHub --> RappiMockAdapter
  DeliveryHub --> DidiFoodMockAdapter
  POS --> MercadoPagoMockProvider
  CustomerPWA --> WhatsappMockBot
  Purchases --> MockOcrProvider
```

## Promociones, analítica y costeo

```mermaid
flowchart LR
  Promotion --> PromotionRule
  Promotion --> Coupon
  Coupon --> Customer
  Branch --> NotificationTemplate
  NotificationTemplate --> Notification
  Branch --> AuditLog
  Branch --> EventLog
  ProductBuilderTemplate --> Product
  CostSnapshot --> ProductCost
  ProductCost --> Product
```

## Persistencia operativa Phase 1C

```mermaid
flowchart LR
  POS --> Zustand
  Zustand --> ServerActions
  ServerActions --> Prisma
  Prisma --> Order
  Prisma --> Payment
  Prisma --> CashShift
  Prisma --> KitchenTicket
  Prisma --> PrintJob
  Prisma --> OperationalCut
  Prisma --> CustomerDisplay
  ServerActions --> OfflineFallback
```
